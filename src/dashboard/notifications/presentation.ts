import type { Notice } from './model'
export function noticeHref(n: Notice) {
  return n.announcementId ? '/client/announcements/' + encodeURIComponent(n.announcementId)
    : '/client/notifications/' + encodeURIComponent(n.id)
}
