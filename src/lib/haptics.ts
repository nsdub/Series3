import { Capacitor } from '@capacitor/core'
import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics'

/**
 * A verdict you can feel: a success tick for a right answer, a heavier
 * double buzz for a wrong one. Native apps only; it does nothing in a browser
 * or a test.
 */
export function feelVerdict(correct: boolean): void {
  if (!Capacitor.isNativePlatform()) return
  void Haptics.notification({ type: correct ? NotificationType.Success : NotificationType.Error })
    .catch(() => Haptics.impact({ style: ImpactStyle.Light }).catch(() => {}))
}
