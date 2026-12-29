import { createLucideIcon } from 'lucide-react'

// Rounded outline glyphs traced to the supplied control-center motifs.
function icon(name: string, d: string) {
  return createLucideIcon(name, [['path', {d, key:name}]])
}
export const ControlUsers = icon('ControlUsers',
  'M15 20H2v-1a5 5 0 0 1 5-5h3a5 5 0 0 1 5 5v1z M12 7.5a3.5 3.5 0 1 1-7 0 3.5 3.5 0 0 1 7 0 M16 4a3.5 3.5 0 1 1 0 7 M17 14q5 0 5 6h-4')
export const ControlRole = icon('ControlRole',
  'M14 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0 M12 14H8a6 6 0 0 0-6 6h10 M22 18a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0')
export const ControlTeam = icon('ControlTeam',
  'M14 5a3 3 0 1 1-6 0 3 3 0 0 1 6 0 M17 19V9l4-2v12 M3 11v8h11v-6a4 4 0 0 0-4-3H8M1 22h22M6 14v2')
export const ControlChart = icon('ControlChart',
  'M2 14q0-1 1-1h2q1 0 1 1v6q0 1-1 1H3q-1 0-1-1z M10 9q0-1 1-1h2q1 0 1 1v11q0 1-1 1h-2q-1 0-1-1z M18 4q0-1 1-1h2q1 0 1 1v16q0 1-1 1h-2q-1 0-1-1z')
export const ControlReport = icon('ControlReport',
  'M2 9a2 2 0 0 1 4 0v10a2 2 0 0 1-4 0z M10 5a2 2 0 0 1 4 0v14a2 2 0 0 1-4 0z M18 12a2 2 0 0 1 4 0v7a2 2 0 0 1-4 0z')
export const ControlApproval = icon('ControlApproval',
  'M17 4H5Q2 4 2 7v12q0 2 3 2h13q2 0 2-3v-7 M7 12l4 4L22 4')
export const ControlWallet = icon('ControlWallet',
  'M7 8V6a4 4 0 1 1 8 0v2 M19 10q0-2-2-2H4Q2 8 2 10v9q0 2 2 2h13q2 0 2-2v-1 M22 12h-6a3 3 0 0 0 0 6h6z M17 15h.1')
export const ControlWithdrawal = icon('ControlWithdrawal',
  'M20 12V6q0-2-2-2H4Q2 4 2 6v12q0 2 2 2h8 M12 15h10m-4-4 4 4-4 4')
export const ControlCms = icon('ControlCms',
  'M5 3h14q3 0 3 3v12q0 3-3 3H5q-3 0-3-3V6q0-3 3-3z M6 8h12M6 12h12M6 16h7')
