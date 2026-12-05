import { buildPublishAnnouncementHref, PUBLISH_ANNOUNCEMENT_PATH } from '../lib/publishAnnouncementNav'

describe('publishAnnouncementNav', () => {
  const originalWindow = global.window

  afterEach(() => {
    if (originalWindow) {
      global.window = originalWindow
    } else {
      delete global.window
    }
    localStorage.clear()
  })

  test('buildPublishAnnouncementHref without window points to advertiser signup', () => {
    delete global.window
    const href = buildPublishAnnouncementHref()
    expect(href).toContain('/auth?')
    expect(href).toContain('register=1')
    expect(href).toContain('role=advertiser')
    expect(href).toContain(encodeURIComponent(PUBLISH_ANNOUNCEMENT_PATH))
  })
})