'use client'

import CustomCodeRenderer from '@/components/renderers/CustomCodeRenderer'
import CustomImageRenderer from '@/components/renderers/CustomImageRenderer'
import { FC } from 'react'
import dynamic from 'next/dynamic'

const Output = dynamic(
  async () => (await import('editorjs-react-renderer')).default,
  { ssr: false }
)

interface EditorOutputProps {
  content: any
}

const renderers = {
  image: CustomImageRenderer,
  code: CustomCodeRenderer,
}

const style = {
  paragraph: {
    fontSize: '0.875rem',
    lineHeight: '1.25rem',
  },
}

const EditorOutput: FC<EditorOutputProps> = ({ content }) => {
  if (!content) return null

  let data: any
  try {
    data = typeof content === 'string' ? JSON.parse(content) : content
  } catch (e) {
    return null
  }

  if (!data || !data.blocks || !Array.isArray(data.blocks)) {
    return null
  }

  return (
    <Output
      style={style}
      className='text-sm'
      renderers={renderers}
      data={data}
    />
  )
}

export default EditorOutput
