import * as SecureStore from "expo-secure-store"

const KEY = "reportTicket"

/**
 * 올리기 표를 두는 기기의 안전한 저장소.
 * 화면이 잠긴 동안에도 읽어야 위치를 올린다 — 기기를 켠 뒤 한 번 잠금을 풀었으면 읽힌다.
 * 다른 기기로 옮겨 가거나 백업에 실리지 않는다.
 */
const options: SecureStore.SecureStoreOptions = {
  keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY,
}

export const ticketStorage = {
  read: () => SecureStore.getItemAsync(KEY, options),
  write: (value: string) => SecureStore.setItemAsync(KEY, value, options),
  remove: () => SecureStore.deleteItemAsync(KEY, options),
}
