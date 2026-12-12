"use client";

import React, { useState } from "react";
import { Alert, Button, Input, Modal } from "@/components/ui";
import type { ApiErrorResponse } from "@/types/yearwoven";

export interface DeleteAccountModalProps {
  open: boolean;
  onClose: () => void;
  wallCount: number;
  onDeleted: () => void;
}

const CONFIRM_PHRASE = "DELETE";

export function DeleteAccountModal({
  open,
  onClose,
  wallCount,
  onDeleted,
}: DeleteAccountModalProps) {
  const [confirmationText, setConfirmationText] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isConfirmed = confirmationText.trim().toUpperCase() === CONFIRM_PHRASE;

  function handleClose() {
    if (deleting) return;
    setConfirmationText("");
    setError(null);
    onClose();
  }

  async function handleConfirmDelete() {
    if (!isConfirmed || deleting) return;
    setDeleting(true);
    setError(null);

    try {
      const response = await fetch("/api/account", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
      });

      const payload = (await response.json().catch(() => ({}))) as
        | { deleted?: boolean }
        | ApiErrorResponse;

      if (!response.ok || !("deleted" in payload && payload.deleted)) {
        const errMsg =
          "error" in payload && typeof payload.error === "string"
            ? payload.error
            : "Could not delete your account. Please try again.";
        setError(errMsg);
        return;
      }

      setConfirmationText("");
      onDeleted();
    } catch {
      setError(
        "Could not reach the server to delete your account. Nothing was changed."
      );
    } finally {
      setDeleting(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title="Delete your account permanently?"
      description="This permanently removes your creator account, every wall you created, all contributions, reports, invite links, and stored photos."
      size="md"
      footer={
        <>
          <Button
            type="button"
            variant="secondary"
            size="md"
            onClick={handleClose}
            disabled={deleting}
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant="danger"
            size="md"
            disabled={!isConfirmed}
            loading={deleting}
            loadingText="Deleting account..."
            onClick={handleConfirmDelete}
          >
            Permanently delete account
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <Alert variant="warning" title="This action cannot be undone">
          You currently have{" "}
          <strong className="font-semibold">
            {wallCount} {wallCount === 1 ? "wall" : "walls"}
          </strong>
          . All wall links will stop working immediately and uploaded photos
          will be permanently deleted from private storage.
        </Alert>

        {error ? (
          <Alert variant="error" title="Deletion failed">
            {error}
          </Alert>
        ) : null}

        <Input
          label={`Type ${CONFIRM_PHRASE} to confirm`}
          value={confirmationText}
          onChange={(e) => setConfirmationText(e.target.value)}
          placeholder={CONFIRM_PHRASE}
          autoComplete="off"
          disabled={deleting}
          hint="Confirming permanently deletes your profile, walls, and uploaded photos."
        />
      </div>
    </Modal>
  );
}
