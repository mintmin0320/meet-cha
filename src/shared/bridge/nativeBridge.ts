import {
  NATIVE_EVENT,
  readNativeMessage,
  writeMessage,
  type NativeMessage,
  type WebMessage,
} from "@meet-cha/bridge"

/**
 * 앱 껍데기와 말하는 다리. 웹이 앱 안에서 돌고 있을 때만 있다.
 *
 * **「앱 안인가」는 여기 한곳에서만 판정한다.** 화면은 묻지 않는다 — 다리가 필요한 기능(위치의 출처, 올리기 표)이
 * 다리가 있는지 보고 갈아 끼운다.
 */
export type NativeBridge = {
  post(message: WebMessage): void
  /** 앱이 보낸 메시지를 받는다. 구독을 끊는 함수를 돌려준다. */
  subscribe(onMessage: (message: NativeMessage) => void): () => void
}

/** 다리가 쓰는 창의 부분. 브라우저 없이도 규칙을 시험하려고 좁혀서 받는다. */
export type BridgeWindow = {
  /** 앱 껍데기의 웹뷰가 심어 주는 것. 브라우저에는 없다 */
  ReactNativeWebView?: { postMessage(message: string): void }
  addEventListener(type: string, listener: (event: Event) => void): void
  removeEventListener(type: string, listener: (event: Event) => void): void
}

/** 이 창이 앱 껍데기 안이면 다리를, 브라우저면 null 을 돌려준다. */
export function findNativeBridge(
  target: BridgeWindow | undefined,
): NativeBridge | null {
  const webView = target?.ReactNativeWebView
  if (!target || !webView) return null

  return {
    post(message) {
      webView.postMessage(writeMessage(message))
    },
    subscribe(onMessage) {
      function listener(event: Event) {
        // 모양이 틀리거나 모르는 메시지는 버린다. 앱이 웹보다 새 판일 수 있다.
        const message = readNativeMessage(
          "detail" in event ? event.detail : undefined,
        )
        if (message) onMessage(message)
      }
      target.addEventListener(NATIVE_EVENT, listener)
      return () => target.removeEventListener(NATIVE_EVENT, listener)
    },
  }
}

/** 이 창의 다리. 앱 껍데기 안이면 있고, 브라우저와 서버에서는 null 이다. */
export const nativeBridge = findNativeBridge(
  typeof window === "undefined" ? undefined : window,
)
