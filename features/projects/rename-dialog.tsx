"use client";

import { useId, useState, type FormEvent } from "react";
import { Loader2Icon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useI18n } from "@/lib/i18n/provider";
import { PROJECT_NAME_MAX_LENGTH } from "@/lib/storage/projects-repository";

interface RenameDialogProps {
  initialName: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (name: string) => Promise<void>;
}

export function RenameDialog({ initialName, open, onOpenChange, onSubmit }: RenameDialogProps) {
  const { t } = useI18n();
  const id = useId();
  const [name, setName] = useState(initialName);
  const [busy, setBusy] = useState(false);
  const [touched, setTouched] = useState(false);
  const trimmed = name.trim();
  const error = !trimmed ? t("validation.nameRequired") : trimmed.length > PROJECT_NAME_MAX_LENGTH ? t("validation.nameTooLong") : null;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setTouched(true);
    if (error) return;
    setBusy(true);
    try {
      await onSubmit(trimmed);
      onOpenChange(false);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !busy && onOpenChange(o)}>
      <DialogContent closeLabel={t("common.close")}>
        <form onSubmit={submit} className="grid gap-5" noValidate>
          <DialogHeader>
            <DialogTitle>{t("projects.renameTitle")}</DialogTitle>
            <DialogDescription className="sr-only">{t("projects.saveDescription")}</DialogDescription>
          </DialogHeader>
          <div className="grid gap-2">
            <Label htmlFor={id}>{t("projects.nameLabel")}</Label>
            <Input
              id={id}
              value={name}
              autoFocus
              maxLength={PROJECT_NAME_MAX_LENGTH + 1}
              onChange={(e) => setName(e.target.value)}
              onFocus={(e) => e.currentTarget.select()}
              aria-invalid={(touched && !!error) || undefined}
              aria-describedby={touched && error ? `${id}-error` : undefined}
            />
            {touched && error && (
              <p id={`${id}-error`} className="text-xs text-destructive">
                {error}
              </p>
            )}
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={busy}>
              {t("common.cancel")}
            </Button>
            <Button type="submit" disabled={busy}>
              {busy && <Loader2Icon className="animate-spin" />}
              {t("common.rename")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
