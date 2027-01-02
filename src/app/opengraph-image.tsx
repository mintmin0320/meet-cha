import { drawDefaultPreview, previewSize } from "@/shared/ui/previewImage"

export const alt = "밋챠"
export const size = previewSize
export const contentType = "image/png"

export default function DefaultPreviewImage() {
  return drawDefaultPreview()
}
