"use client";

import { useRef, useState } from "react";
import { Icon } from "@/components/ui/Icon";
import { photoToDataUrl } from "@/lib/solve-from-photo/photo";
import { sniffImageKind } from "@/lib/upload/verify-image";

/**
 * Photo picker — the one place a photo enters OmniCiv.
 *
 * The owner hit a live bug on his phone: tapping "Take a photo / upload"
 * opened the camera directly, and the camera closed after a few seconds.
 * Two root causes, both fixed here:
 *
 * 1. The old single input carried capture="environment", which on Android
 *    forces the camera app open with no choice. Now there are TWO inputs:
 *    one with capture (opened only by "Take a photo") and one without
 *    (opened by "Choose from gallery"), so the user always chooses —
 *    the camera is never forced.
 * 2. Both inputs are rendered ONCE and never conditionally — they are
 *    never unmounted by a state change while the camera or gallery is
 *    open, which on Android dismisses the picker. They are visually
 *    hidden with absolute positioning, not display:none (some Android
 *    WebViews drop the camera result for a display:none input), and the
 *    value is reset after each pick so the same file can be chosen twice.
 *
 * The camera closing can also be the OS killing the background browser
 * while the camera app is in front on a low-memory phone — the gallery
 * path avoids the camera app entirely and is the reliable one on such a
 * phone. If "Take a photo" still closes on a given phone, "Choose from
 * gallery" always works.
 */
export function PhotoPicker({
  onPhoto,
  onError,
  disabled = false,
  photoChosen = false,
}: {
  /** Called with the downscaled data URL + file name once a photo is read. */
  onPhoto: (dataUrl: string, name: string) => void;
  onError: (message: string) => void;
  disabled?: boolean;
  /** When a photo is already chosen, the camera button reads "Take another". */
  photoChosen?: boolean;
}) {
  // Both inputs live for the whole life of this component. They are never
  // rendered conditionally and never re-created on a state change.
  const cameraRef = useRef<HTMLInputElement>(null);
  const galleryRef = useRef<HTMLInputElement>(null);
  // Reading (downscaling) runs here, inside this component — the parent
  // only hears about the photo once it is read. Without this flag the
  // buttons gave no sign anything was happening between choosing the file
  // and the preview/status appearing.
  const [reading, setReading] = useState(false);

  const onFile = async (file: File | undefined | null) => {
    if (!file) return;
    if (!/^image\/(jpeg|png|webp)$/.test(file.type)) {
      onError("That file is not a photo — send a JPEG, PNG or WebP image.");
      return;
    }
    // file.type is just the claimed MIME — a renamed script or SVG passes
    // it. Sniff the first bytes before reading anything.
    const head = new Uint8Array(await file.slice(0, 12).arrayBuffer());
    if (!sniffImageKind(head)) {
      onError("That file isn't a real JPEG, PNG or WebP photo — a renamed file won't work.");
      return;
    }
    setReading(true);
    try {
      onPhoto(await photoToDataUrl(file), file.name);
    } catch {
      onError("Could not read that photo. Try another one.");
    } finally {
      setReading(false);
    }
  };

  // Reset the value after every pick: choosing the same file twice must
  // fire onChange again.
  const reset = (e: React.ChangeEvent<HTMLInputElement>) => {
    e.target.value = "";
  };

  return (
    <div>
      {/* The inputs are visually hidden but present in the layout — never
          display:none, never conditional, never re-mounted. */}
      <input
        ref={cameraRef}
        type="file"
        accept="image/*"
        capture="environment"
        aria-hidden="true"
        tabIndex={-1}
        className="pointer-events-none absolute h-px w-px opacity-0"
        onChange={(e) => {
          void onFile(e.target.files?.[0]);
          reset(e);
        }}
      />
      <input
        ref={galleryRef}
        type="file"
        accept="image/*"
        aria-hidden="true"
        tabIndex={-1}
        className="pointer-events-none absolute h-px w-px opacity-0"
        onChange={(e) => {
          void onFile(e.target.files?.[0]);
          reset(e);
        }}
      />
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => cameraRef.current?.click()}
          disabled={disabled || reading}
          className="btn btn-primary h-11 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {reading ? (
            <>
              <Icon name="activity" size={17} className="animate-spin" /> Reading photo…
            </>
          ) : (
            <>
              <Icon name="upload" size={17} /> {photoChosen ? "Take another photo" : "Take a photo"}
            </>
          )}
        </button>
        <button
          type="button"
          onClick={() => galleryRef.current?.click()}
          disabled={disabled || reading}
          className="btn btn-soft h-11 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {reading ? (
            <>
              <Icon name="activity" size={16} className="animate-spin" /> Reading photo…
            </>
          ) : (
            <>
              <Icon name="folder" size={16} /> Choose from gallery
            </>
          )}
        </button>
      </div>
    </div>
  );
}
