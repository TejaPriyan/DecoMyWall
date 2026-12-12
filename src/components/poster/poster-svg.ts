import {
  BRAND_NAME,
  BRAND_TAGLINE,
  MEMORY_YEAR,
  WISH_YEAR,
} from '@/config/brand';
import type {
  CreatorContributionDTO,
  PublicContributionDTO,
  PublicWallDTO,
} from '@/types/yearwoven';
import {
  getContributorLabel,
  getMonthLabelForContribution,
  getWallDisplayTitle,
} from '@/components/wall/wall-utils';

export type PosterContributionItem = PublicContributionDTO | CreatorContributionDTO;

function escapeXml(input: string): string {
  return input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function wrapText(text: string, maxCharsPerLine: number, maxLines?: number): string[] {
  const paragraphs = text
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map((p) => p.trim())
    .filter(Boolean);

  const lines: string[] = [];

  for (const paragraph of paragraphs) {
    const words = paragraph.split(/\s+/);
    let current = '';

    for (const word of words) {
      if (!current) {
        if (word.length > maxCharsPerLine) {
          let remaining = word;
          while (remaining.length > maxCharsPerLine) {
            lines.push(remaining.slice(0, maxCharsPerLine));
            remaining = remaining.slice(maxCharsPerLine);
          }
          current = remaining;
        } else {
          current = word;
        }
      } else if (current.length + 1 + word.length <= maxCharsPerLine) {
        current = `${current} ${word}`;
      } else {
        lines.push(current);
        current = word;
      }
    }

    if (current) {
      lines.push(current);
    }
  }

  if (maxLines && lines.length > maxLines) {
    const trimmed = lines.slice(0, maxLines);
    const last = trimmed[maxLines - 1] ?? '';
    trimmed[maxLines - 1] =
      last.length > maxCharsPerLine - 3
        ? `${last.slice(0, maxCharsPerLine - 3).trimEnd()}...`
        : `${last}...`;
    return trimmed;
  }

  return lines;
}

export function filterPosterContributions(
  contributions: PosterContributionItem[],
  includeUnpublished: boolean
): PosterContributionItem[] {
  return contributions.filter((item) => {
    if (item.is_sealed) return false;
    if ('moderation_status' in item) {
      if (item.moderation_status === 'removed') return false;
      if (!includeUnpublished && item.moderation_status !== 'published') {
        return false;
      }
    }
    return true;
  });
}

export function generateKeepsakePosterSvg(params: {
  wall: PublicWallDTO;
  contributions: PosterContributionItem[];
  includeUnpublished?: boolean;
}): string {
  const { wall, includeUnpublished = false } = params;
  const visible = filterPosterContributions(params.contributions, includeUnpublished);

  const width = 1200;
  const marginX = 76;
  const contentWidth = width - marginX * 2;
  const colGap = 28;
  const colWidth = (contentWidth - colGap) / 2;

  const title = getWallDisplayTitle(wall);
  const titleLines = wrapText(title, 38, 2);
  const subtitleLines = wall.relationship_note
    ? wrapText(wall.relationship_note, 78, 2)
    : [];

  const memoryCount = visible.filter((c) => Boolean(c.memory_text?.trim())).length;
  const wishCount = visible.filter((c) => Boolean(c.wish_text?.trim())).length;
  const tinyPlans = visible.filter((c) => Boolean(c.shared_plan_text?.trim()));
  const unlockedOpenWhenCount = visible.filter(
    (c) => Boolean(c.open_when_prompt?.trim()) && !c.is_open_when_locked && Boolean(c.open_when_text?.trim())
  ).length;

  // Header layout calculations
  let cursorY = 128;
  const titleStartY = cursorY + 34;
  cursorY = titleStartY + titleLines.length * 46;

  const recipientY = cursorY + 12;
  cursorY = recipientY + 32;

  const subtitleStartY = cursorY + 6;
  if (subtitleLines.length > 0) {
    cursorY = subtitleStartY + subtitleLines.length * 24 + 14;
  } else {
    cursorY += 10;
  }

  const statsY = cursorY + 14;
  const statsHeight = 76;
  cursorY = statsY + statsHeight + 44;

  // Build two-column card layout dynamically so cards never overlap or clip
  interface PreparedCard {
    x: number;
    y: number;
    height: number;
    author: string;
    meta: string;
    memoryLines: string[];
    wishLines: string[];
    planLines: string[];
    openWhenPromptLines: string[];
    openWhenTextLines: string[];
  }

  const colHeights = [cursorY, cursorY];
  const cards: PreparedCard[] = [];
  const lineHeight = 20;

  for (const item of visible) {
    const targetCol = colHeights[0] <= colHeights[1] ? 0 : 1;
    const x = marginX + targetCol * (colWidth + colGap);
    const y = colHeights[targetCol];

    const author = getContributorLabel(item);
    const monthLabel = getMonthLabelForContribution(item);
    const statusLabel =
      'moderation_status' in item && item.moderation_status !== 'published'
        ? ` (${item.moderation_status})`
        : '';
    const meta = [monthLabel, statusLabel.trim()].filter(Boolean).join(' - ');

    const memoryLines = item.memory_text?.trim()
      ? wrapText(item.memory_text.trim(), 54, 9)
      : [];
    const wishLines = item.wish_text?.trim()
      ? wrapText(item.wish_text.trim(), 52, 6)
      : [];
    const planLines = item.shared_plan_text?.trim()
      ? wrapText(item.shared_plan_text.trim(), 52, 4)
      : [];

    // Strict privacy: never include locked Open-When note content in poster export
    const canShowOpenWhenText =
      Boolean(item.open_when_prompt?.trim()) &&
      !item.is_open_when_locked &&
      Boolean(item.open_when_text?.trim());
    const openWhenPromptLines = canShowOpenWhenText
      ? wrapText(item.open_when_prompt!.trim(), 50, 2)
      : [];
    const openWhenTextLines = canShowOpenWhenText
      ? wrapText(item.open_when_text!.trim(), 52, 6)
      : [];

    let cardHeight = 64; // header + padding
    if (memoryLines.length > 0) {
      cardHeight += 22 + memoryLines.length * lineHeight + 14;
    }
    if (wishLines.length > 0) {
      cardHeight += 28 + wishLines.length * lineHeight + 18;
    }
    if (planLines.length > 0) {
      cardHeight += 26 + planLines.length * lineHeight + 14;
    }
    if (openWhenTextLines.length > 0) {
      cardHeight +=
        26 + (openWhenPromptLines.length + openWhenTextLines.length) * lineHeight + 16;
    }
    cardHeight = Math.max(cardHeight, 108);

    cards.push({
      x,
      y,
      height: cardHeight,
      author,
      meta,
      memoryLines,
      wishLines,
      planLines,
      openWhenPromptLines,
      openWhenTextLines,
    });

    colHeights[targetCol] = y + cardHeight + 22;
  }

  let nextY = Math.max(colHeights[0], colHeights[1]) + 18;
  if (visible.length === 0) {
    nextY += 100;
  }

  // Tiny Plans summary band
  const preparedPlans = tinyPlans.map((item) => ({
    author: getContributorLabel(item),
    lines: wrapText(item.shared_plan_text!.trim(), 86, 3),
  }));

  const plansSectionStartY = nextY;
  let plansSectionHeight = 0;
  if (preparedPlans.length > 0) {
    plansSectionHeight = 76;
    for (const plan of preparedPlans) {
      plansSectionHeight += plan.lines.length * 20 + 24;
    }
    plansSectionHeight += 16;
    nextY = plansSectionStartY + plansSectionHeight + 36;
  }

  const footerY = nextY + 28;
  const totalHeight = footerY + 116;

  const svgParts: string[] = [];
  svgParts.push(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${totalHeight}" viewBox="0 0 ${width} ${totalHeight}" fill="none">`
  );
  svgParts.push(
    `<title>${escapeXml(`${title} - ${BRAND_NAME} Keepsake Poster (${MEMORY_YEAR}-${WISH_YEAR})`)}</title>`
  );
  svgParts.push(
    `<defs>
      <style>
        .serif { font-family: Georgia, "Times New Roman", serif; }
        .sans { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; }
      </style>
    </defs>`
  );

  // Archival paper base and double-ruled letterpress border
  svgParts.push(`<rect width="${width}" height="${totalHeight}" fill="#FBF7F0"/>`);
  svgParts.push(
    `<rect x="28" y="28" width="${width - 56}" height="${totalHeight - 56}" rx="12" fill="#FFFDF9" stroke="#162238" stroke-opacity="0.34" stroke-width="1.8"/>`
  );
  svgParts.push(
    `<rect x="40" y="40" width="${width - 80}" height="${totalHeight - 80}" rx="8" fill="none" stroke="#D4A44C" stroke-opacity="0.6" stroke-width="1.2"/>`
  );

  // Archival corner accents
  const corners = [
    `M54 92V54H92`,
    `M${width - 92} 54H${width - 54}V92`,
    `M54 ${totalHeight - 92}V${totalHeight - 54}H92`,
    `M${width - 92} ${totalHeight - 54}H${width - 54}V${totalHeight - 92}`,
  ];
  for (const d of corners) {
    svgParts.push(`<path d="${d}" stroke="#1F4E46" stroke-width="1.6" stroke-opacity="0.72"/>`);
  }

  // Top star crest divider
  svgParts.push(
    `<g>
      <line x1="360" y1="84" x2="554" y2="84" stroke="#162238" stroke-opacity="0.3" stroke-width="1.1"/>
      <line x1="646" y1="84" x2="840" y2="84" stroke="#162238" stroke-opacity="0.3" stroke-width="1.1"/>
      <circle cx="600" cy="84" r="14" fill="#FBF7F0" stroke="#D4A44C" stroke-width="1.3"/>
      <path d="M600 74L602.4 81.6L610 84L602.4 86.4L600 94L597.6 86.4L590 84L597.6 81.6L600 74Z" fill="#162238"/>
    </g>`
  );

  // Header eyebrow, title, recipient, subtitle
  svgParts.push(
    `<text x="600" y="122" text-anchor="middle" class="sans" font-size="12" font-weight="600" letter-spacing="2.8" fill="#1F4E46">${escapeXml(
      `${BRAND_NAME.toUpperCase()} KEEPSAKE POSTER - ${MEMORY_YEAR} TO ${WISH_YEAR}`
    )}</text>`
  );

  titleLines.forEach((line, idx) => {
    svgParts.push(
      `<text x="600" y="${titleStartY + idx * 46}" text-anchor="middle" class="serif" font-size="38" font-weight="700" fill="#162238">${escapeXml(
        line
      )}</text>`
    );
  });

  svgParts.push(
    `<text x="600" y="${recipientY}" text-anchor="middle" class="serif" font-size="20" fill="#4A453E">${escapeXml(
      `Gathered for ${wall.recipient_display_name}`
    )}</text>`
  );

  subtitleLines.forEach((line, idx) => {
    svgParts.push(
      `<text x="600" y="${subtitleStartY + idx * 24}" text-anchor="middle" class="sans" font-size="14" fill="#5B554D">${escapeXml(
        line
      )}</text>`
    );
  });

  // Summary stats band
  svgParts.push(
    `<rect x="${marginX}" y="${statsY}" width="${contentWidth}" height="${statsHeight}" rx="10" fill="#F3ECE0" stroke="#D8CEBC" stroke-width="1"/>`
  );

  const statItems = [
    { value: String(visible.length), label: 'Published Notes' },
    { value: String(memoryCount), label: `${MEMORY_YEAR} Memories` },
    { value: String(wishCount), label: `${WISH_YEAR} Wishes` },
    { value: String(tinyPlans.length), label: 'Tiny Plans' },
    { value: String(unlockedOpenWhenCount), label: 'Open-When Notes' },
  ];
  const statColWidth = contentWidth / statItems.length;

  statItems.forEach((stat, idx) => {
    const cx = marginX + statColWidth * idx + statColWidth / 2;
    if (idx > 0) {
      const dividerX = marginX + statColWidth * idx;
      svgParts.push(
        `<line x1="${dividerX}" y1="${statsY + 16}" x2="${dividerX}" y2="${statsY + statsHeight - 16}" stroke="#D8CEBC" stroke-width="1"/>`
      );
    }
    svgParts.push(
      `<text x="${cx}" y="${statsY + 34}" text-anchor="middle" class="serif" font-size="24" font-weight="700" fill="#162238">${escapeXml(
        stat.value
      )}</text>`
    );
    svgParts.push(
      `<text x="${cx}" y="${statsY + 56}" text-anchor="middle" class="sans" font-size="11" font-weight="600" letter-spacing="0.8" fill="#5B554D">${escapeXml(
        stat.label.toUpperCase()
      )}</text>`
    );
  });

  // Empty state or cards
  if (cards.length === 0) {
    svgParts.push(
      `<text x="600" y="${cursorY + 46}" text-anchor="middle" class="serif" font-size="20" fill="#5B554D">No published memories are ready to print yet.</text>`
    );
  } else {
    for (const card of cards) {
      svgParts.push(
        `<rect x="${card.x}" y="${card.y}" width="${colWidth}" height="${card.height}" rx="10" fill="#FFFDF9" stroke="#D8CEBC" stroke-width="1.2"/>`
      );
      // Subtle top accent ribbon bar
      svgParts.push(
        `<rect x="${card.x}" y="${card.y}" width="${colWidth}" height="4" rx="2" fill="#D4A44C" fill-opacity="0.72"/>`
      );

      let yCursor = card.y + 30;
      svgParts.push(
        `<text x="${card.x + 22}" y="${yCursor}" class="serif" font-size="18" font-weight="700" fill="#162238">${escapeXml(
          card.author
        )}</text>`
      );

      if (card.meta) {
        svgParts.push(
          `<text x="${card.x + colWidth - 22}" y="${yCursor}" text-anchor="end" class="sans" font-size="11.5" font-weight="600" fill="#1F4E46">${escapeXml(
            card.meta
          )}</text>`
        );
      }

      yCursor += 14;
      svgParts.push(
        `<line x1="${card.x + 22}" y1="${yCursor}" x2="${card.x + colWidth - 22}" y2="${yCursor}" stroke="#E7DFD1" stroke-width="1"/>`
      );
      yCursor += 22;

      if (card.memoryLines.length > 0) {
        svgParts.push(
          `<text x="${card.x + 22}" y="${yCursor}" class="sans" font-size="10.5" font-weight="700" letter-spacing="1.2" fill="#5B554D">${escapeXml(
            `MEMORY FROM ${MEMORY_YEAR}`
          )}</text>`
        );
        yCursor += 18;
        for (const line of card.memoryLines) {
          svgParts.push(
            `<text x="${card.x + 22}" y="${yCursor}" class="sans" font-size="13.5" fill="#252320">${escapeXml(
              line
            )}</text>`
          );
          yCursor += lineHeight;
        }
        yCursor += 10;
      }

      if (card.wishLines.length > 0) {
        const boxHeight = 24 + card.wishLines.length * lineHeight + 10;
        svgParts.push(
          `<rect x="${card.x + 20}" y="${yCursor - 12}" width="${colWidth - 40}" height="${boxHeight}" rx="6" fill="#F6F1E7" stroke="#E2D9C8" stroke-width="0.9"/>`
        );
        svgParts.push(
          `<text x="${card.x + 32}" y="${yCursor + 6}" class="sans" font-size="10.5" font-weight="700" letter-spacing="1.2" fill="#1F4E46">${escapeXml(
            `WISH FOR ${WISH_YEAR}`
          )}</text>`
        );
        yCursor += 24;
        for (const line of card.wishLines) {
          svgParts.push(
            `<text x="${card.x + 32}" y="${yCursor}" class="serif" font-size="14" fill="#162238">${escapeXml(
              line
            )}</text>`
          );
          yCursor += lineHeight;
        }
        yCursor += 14;
      }

      if (card.planLines.length > 0) {
        svgParts.push(
          `<text x="${card.x + 22}" y="${yCursor}" class="sans" font-size="10.5" font-weight="700" letter-spacing="1.2" fill="#8C641E">${escapeXml(
            `TINY PLAN FOR ${WISH_YEAR}`
          )}</text>`
        );
        yCursor += 18;
        for (const line of card.planLines) {
          svgParts.push(
            `<text x="${card.x + 22}" y="${yCursor}" class="sans" font-size="13" fill="#252320">${escapeXml(
              line
            )}</text>`
          );
          yCursor += lineHeight;
        }
        yCursor += 10;
      }

      if (card.openWhenTextLines.length > 0) {
        svgParts.push(
          `<text x="${card.x + 22}" y="${yCursor}" class="sans" font-size="10.5" font-weight="700" letter-spacing="1.2" fill="#5D4E7A">OPEN-WHEN NOTE</text>`
        );
        yCursor += 18;
        for (const line of card.openWhenPromptLines) {
          svgParts.push(
            `<text x="${card.x + 22}" y="${yCursor}" class="serif" font-size="13.5" font-weight="700" fill="#162238">${escapeXml(
              line
            )}</text>`
          );
          yCursor += lineHeight;
        }
        for (const line of card.openWhenTextLines) {
          svgParts.push(
            `<text x="${card.x + 22}" y="${yCursor}" class="sans" font-size="13" fill="#252320">${escapeXml(
              line
            )}</text>`
          );
          yCursor += lineHeight;
        }
      }
    }
  }

  // Dedicated Tiny Plans keepsake box
  if (preparedPlans.length > 0) {
    svgParts.push(
      `<rect x="${marginX}" y="${plansSectionStartY}" width="${contentWidth}" height="${plansSectionHeight}" rx="10" fill="#FBF5E8" stroke="#D4A44C" stroke-opacity="0.65" stroke-width="1.2"/>`
    );
    svgParts.push(
      `<text x="${marginX + 26}" y="${plansSectionStartY + 34}" class="serif" font-size="22" font-weight="700" fill="#162238">${escapeXml(
        `Tiny Plans for ${WISH_YEAR}`
      )}</text>`
    );
    svgParts.push(
      `<line x1="${marginX + 26}" y1="${plansSectionStartY + 48}" x2="${width - marginX - 26}" y2="${plansSectionStartY + 48}" stroke="#D4A44C" stroke-opacity="0.45" stroke-width="1"/>`
    );

    let planY = plansSectionStartY + 74;
    preparedPlans.forEach((plan, idx) => {
      svgParts.push(
        `<text x="${marginX + 26}" y="${planY}" class="sans" font-size="13.5" font-weight="700" fill="#1F4E46">${idx + 1}. ${escapeXml(
          plan.author
        )}</text>`
      );
      planY += 20;
      for (const line of plan.lines) {
        svgParts.push(
          `<text x="${marginX + 46}" y="${planY}" class="sans" font-size="13.5" fill="#252320">${escapeXml(
            line
          )}</text>`
        );
        planY += 20;
      }
      planY += 6;
    });
  }

  // Archival footer colophon
  svgParts.push(
    `<line x1="${marginX}" y1="${footerY}" x2="${width - marginX}" y2="${footerY}" stroke="#D8CEBC" stroke-width="1"/>`
  );
  svgParts.push(
    `<text x="600" y="${footerY + 32}" text-anchor="middle" class="serif" font-size="14" fill="#162238">${escapeXml(
      BRAND_TAGLINE
    )}</text>`
  );
  svgParts.push(
    `<text x="600" y="${footerY + 54}" text-anchor="middle" class="sans" font-size="11" letter-spacing="1.4" fill="#5B554D">${escapeXml(
      `${BRAND_NAME.toUpperCase()} - ARCHIVAL KEEPSAKE EDITION`
    )}</text>`
  );

  svgParts.push(`</svg>`);
  return svgParts.join('\n');
}
