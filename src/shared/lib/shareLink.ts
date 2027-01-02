type ShareLinkInput = {
  title: string
  /** 링크 앞에 붙는 말 */
  text: string
  url: string
}

/**
 * 링크를 상대에게 넘긴다. 환경마다 되는 방법이 달라 세 단계로 물러난다:
 * 기기의 공유 창 → 클립보드 → 옛 방식 복사. 어느 것도 안 되면 false.
 */
export async function shareLink({
  title,
  text,
  url,
}: ShareLinkInput): Promise<boolean> {
  if (typeof window === "undefined") return false

  if (typeof navigator.share === "function") {
    try {
      await navigator.share({ title, text, url })
      return true
    } catch (error) {
      // 사용자가 공유 창을 닫은 건 실패가 아니다. 다른 방법으로 넘어가지 않는다.
      if (error instanceof DOMException && error.name === "AbortError")
        return false
    }
  }

  return copyText([text, url].filter(Boolean).join("\n"))
}

/** 글자를 클립보드에 넣는다. 클립보드 기능이 안 되면 옛 방식으로 물러난다. 둘 다 안 되면 false. */
export async function copyText(text: string): Promise<boolean> {
  if (typeof window === "undefined") return false

  if (navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text)
      return true
    } catch {
      // 권한이 없거나 안전하지 않은 주소일 때. 아래 방식으로 넘어간다.
    }
  }

  try {
    const input = document.createElement("input")
    input.value = text
    document.body.appendChild(input)
    input.select()
    const copied = document.execCommand("copy")
    document.body.removeChild(input)
    return copied
  } catch {
    return false
  }
}
