import {
  LayoutTemplate,
  Boxes,
  Layers,
  ImageIcon,
  Puzzle,
  ShieldCheck,
  Code2,
} from 'lucide-react'

export const SIDEBAR_COLLAPSED_KEY = 'tc-editor-sidebar-collapsed'

export const SIDEBAR_TABS = [
  { id: 'layouts', label: 'Design', shortLabel: 'Design', hint: 'Ready-made full page templates', icon: LayoutTemplate },
  { id: 'flow', label: 'Funnel Logic', shortLabel: 'Funnel', hint: 'Required OTP & subscription blocks', icon: ShieldCheck },
  { id: 'sections', label: 'Sections', shortLabel: 'Sections', hint: 'Drag layout blocks and cards', icon: Layers },
  { id: 'parts', label: 'Elements', shortLabel: 'Elements', hint: 'Text, buttons, photos & inputs', icon: Puzzle },
  { id: 'photos', label: 'Uploads', shortLabel: 'Uploads', hint: 'Upload and place custom images', icon: ImageIcon },
  { id: 'structure', label: 'Layers', shortLabel: 'Layers', hint: 'Navigate nested page elements', icon: Boxes },
  { id: 'code', label: 'Code', shortLabel: 'Code', hint: 'Edit raw HTML and CSS directly', icon: Code2 },
]

function findHeadingInSection(section) {
  if (!section) return null
  const tag = section.get('tagName')
  const gjsType = section.get('data-gjs-type')
  if (tag === 'h2' && gjsType === 'text') return section
  for (const child of section.components()) {
    const result = findHeadingInSection(child)
    if (result) return result
  }
  return null
}

export function updateBackgroundText(editor, text) {
  if (!editor) return
  const wrapper = editor.getWrapper()
  if (!wrapper) return
  const components = wrapper.components()
  const lastSection = components.at(components.length - 1)
  if (!lastSection) return
  const heading = findHeadingInSection(lastSection)
  if (heading) heading.set('content', text)
}
