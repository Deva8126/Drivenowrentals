import { createClient, isSupabaseConfigured } from "./client";

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") resolve(reader.result);
      else reject(new Error("Failed to read file"));
    };
    reader.onerror = () => reject(new Error("File read failed"));
    reader.readAsDataURL(file);
  });
}

export async function uploadFileToStorage(
  bucket: "car-images" | "licenses",
  file: File,
  folder = "uploads"
): Promise<{ url: string; previewUrl: string; error?: string }> {
  const previewUrl = await readFileAsDataUrl(file);

  if (!isSupabaseConfigured()) {
    return { url: previewUrl, previewUrl };
  }

  const supabase = createClient();
  if (!supabase) {
    return { url: previewUrl, previewUrl };
  }

  const ext = file.name.split(".").pop() || "jpg";
  const safeName = `${folder}/${Date.now()}-${Math.random()
    .toString(36)
    .slice(2, 8)}.${ext}`;

  const { error } = await supabase.storage.from(bucket).upload(safeName, file, {
    cacheControl: "3600",
    upsert: false,
  });

  if (error) {
    // Graceful fallback to preview data URL if user isn't authenticated yet
    return { url: previewUrl, previewUrl, error: error.message };
  }

  if (bucket === "car-images") {
    const { data } = supabase.storage.from(bucket).getPublicUrl(safeName);
    return { url: data.publicUrl, previewUrl };
  }

  // Private bucket ('licenses'): return signed URL (7 days)
  const { data: signedData } = await supabase.storage
    .from(bucket)
    .createSignedUrl(safeName, 60 * 60 * 24 * 7);

  return {
    url: signedData?.signedUrl || safeName,
    previewUrl,
  };
}
