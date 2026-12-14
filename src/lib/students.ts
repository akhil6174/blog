/** The Students section's tools, listed once for the hub page, the side panel on each tool and the sitemap order.
 * hue: the tool's colour (.hue-* classes in global.css). */
export const STUDENT_TOOLS = [
  { href: '/students/dsa-sheet/', hue: 'violet', name: 'DSA sheet with tracker', short: '172 must-do problems by topic, progress charts, streaks and badges.', icon: 'M9 11l3 3 8-8M20 12v7a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h9' },
  { href: '/students/resume-builder/', hue: 'sky', name: 'Resume builder', short: 'Ten ATS-friendly templates, your colour, and a free PDF download.', icon: 'M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zM14 2v6h6M8 13h8M8 17h6M8 9h2' },
  { href: '/students/portfolio-builder/', hue: 'rose', name: 'Portfolio website builder', short: '14 templates, your own colours, projects and photo. Download and host free on Netlify or Vercel.', icon: 'M3 4h18v12H3zM8 20h8M12 16v4M7 8h6M7 11h10' },
  { href: '/students/attendance-calculator/', hue: 'teal', name: 'Attendance calculator', short: 'How many classes you can miss at 75%, or must attend to recover.', icon: 'M8 2v4M16 2v4M3 10h18M5 4h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2ZM9 15l2 2 4-4' },
  { href: '/students/cgpa-calculator/', hue: 'amber', name: 'SGPA and CGPA calculator', short: 'Credit-weighted SGPA for a semester and CGPA across semesters.', icon: 'M4 19V5M4 19h16M8 15v-4M12 15V8M16 15v-6' },
  { href: '/students/cgpa-to-percentage/', hue: 'green', name: 'CGPA to percentage', short: 'Convert your CGPA with your university’s formula.', icon: 'M19 5 5 19M7.5 9a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3ZM16.5 18a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3Z' },
  { href: '/students/gate-cse/', hue: 'violet', name: 'GATE CSE practice', short: '5,000 practice questions across 10 GATE CSE subjects, with answers.', icon: 'M4 19.5A2.5 2.5 0 0 1 6.5 17H20V3H6.5A2.5 2.5 0 0 0 4 5.5zM4 19.5A2.5 2.5 0 0 0 6.5 22H20v-5M8 7h8M8 11h6' },
] as const;
