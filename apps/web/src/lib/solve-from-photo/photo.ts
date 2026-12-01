/**
 * Client-side photo preparation, shared by "Solve from a photo" and the
 * orchestrator chat. A phone photo is downscaled to a readable size (and
 * its EXIF orientation honoured) before it is sent — a full-resolution
 * photo is slow and can exceed the orchestrator's 6 MB limit. Screenshots
 * stay legible at 1600 px wide.
 */
const MAX_DIM = 1600;

export async function photoToDataUrl(file: File): Promise<string> {
  try {
    const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
    const scale = Math.min(1, MAX_DIM / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("no canvas");
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    return canvas.toDataURL("image/jpeg", 0.85);
  } catch {
    // Fallback: send the file as-is; the server rejects anything over 8 MB
    // with a plain message.
    return await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(new Error("Could not read the photo."));
      reader.readAsDataURL(file);
    });
  }
}
