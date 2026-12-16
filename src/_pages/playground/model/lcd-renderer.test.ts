import { expect, it } from 'vitest'
import { changeSetting } from './camera-controls'
import { createInitialCameraState } from './camera-engine'
import { getMenuRowsForTab, quickSettings } from './lcd-renderer'

it('uses the displayed setting in both the i menu and the shooting menu', () => {
  const s = createInitialCameraState()
  const quick = quickSettings(s)
  expect(quick).toHaveLength(12)
  const changed = changeSetting(s, quick[1][0])
  expect(changed.whiteBalance).not.toBe(s.whiteBalance)
  expect(changed.releaseMode).toBe(s.releaseMode)
  expect(getMenuRowsForTab('photo')[5].getValue(changed)).toBe(
    quickSettings(changed)[1][1],
  )
  expect(quickSettings({ ...s, videoMode: true })[2][0]).toBe(
    'Frame size/frame rate',
  )
})
