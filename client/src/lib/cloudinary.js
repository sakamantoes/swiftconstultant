const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);

export async function uploadImageToCloudinary(file) {
  const cloudName = import.meta.env.VITE_CLOUD_NAME;
  const uploadPreset = import.meta.env.VITE_CLOUDINARY_PRESET;
  if (!cloudName || !uploadPreset) {
    throw new Error('Cloudinary upload is not configured. Set VITE_CLOUD_NAME and VITE_CLOUDINARY_PRESET in the client environment.');
  }
  if (!IMAGE_TYPES.has(file?.type)) throw new Error('Choose a JPEG, PNG, or WebP image.');
  if (file.size > MAX_IMAGE_BYTES) throw new Error('Image must be 5 MB or smaller.');

  const form = new FormData();
  form.append('file', file);
  form.append('upload_preset', uploadPreset);

  let response;
  try {
    response = await fetch(`https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/image/upload`, {
      method: 'POST',
      body: form,
    });
  } catch {
    throw new Error('Could not connect to Cloudinary. Check your connection and try again.');
  }

  const result = await response.json().catch(() => ({}));
  if (!response.ok || !result.secure_url || !result.public_id) {
    throw new Error(result.error?.message || 'Cloudinary could not upload this image.');
  }

  return {
    url: result.secure_url,
    publicId: result.public_id,
    originalFilename: file.name,
    format: result.format,
    bytes: result.bytes,
    width: result.width,
    height: result.height,
  };
}
