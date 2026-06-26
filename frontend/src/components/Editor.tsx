'use client'

import EditorJS from '@editorjs/editorjs'
import { zodResolver } from '@hookform/resolvers/zod'
import { usePathname, useRouter } from 'next/navigation'
import { useCallback, useEffect, useRef, useState } from 'react'
import { useForm } from 'react-hook-form'
import TextareaAutosize from 'react-textarea-autosize'
import { z } from 'zod'

import { toast } from '@/hooks/use-toast'
import { uploadFiles } from '@/lib/uploadthing'
import { PostCreationRequest, PostValidator } from '@/lib/validators/post'
import { useMutation } from '@tanstack/react-query'
import axios from 'axios'
import { ImagePlus, Loader2 } from 'lucide-react'

import '@/styles/editor.css'

type FormData = z.infer<typeof PostValidator>

interface EditorProps {
  subredditId?: string
  subreddits: { id: string; name: string }[]
}

export const Editor: React.FC<EditorProps> = ({
  subredditId,
  subreddits,
}) => {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FormData>({
    resolver: zodResolver(PostValidator),
    defaultValues: {
      subredditId,
      title: '',
      content: null,
    },
  })

  const ref = useRef<EditorJS>()
  const _titleRef = useRef<HTMLTextAreaElement>(null)
  const router = useRouter()
  const [isMounted, setIsMounted] = useState<boolean>(false)
  const pathname = usePathname()

  // 🌍 Selected subreddit state
  const [selectedSubreddit, setSelectedSubreddit] = useState(
    subredditId || ''
  )

  const [isUploadingImage, setIsUploadingImage] = useState<boolean>(false)

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    setIsUploadingImage(true)
    try {
      const [res] = await uploadFiles('imageUploader', {
        files: [file],
      })
      if (res && res.url) {
        ref.current?.blocks.insert('image', {
          file: {
            url: res.url,
          },
        })
        toast({
          description: 'Image added successfully to editor!',
        })
      }
    } catch (error) {
      toast({
        title: 'Error uploading image',
        description: 'Please try again.',
        variant: 'destructive',
      })
    } finally {
      setIsUploadingImage(false)
    }
  }

  const { mutate: createPost } = useMutation({
    mutationFn: async ({
      title,
      content,
      subredditId,
    }: PostCreationRequest) => {
      const payload: PostCreationRequest = {
        title,
        content,
        subredditId,
      }
      const { data } = await axios.post(
        '/api/subreddit/post/create',
        payload
      )
      return data
    },
    onError: () => {
      return toast({
        title: 'Something went wrong.',
        description: 'Your post was not published. Please try again.',
        variant: 'destructive',
      })
    },
    onSuccess: () => {
      const newPathname = pathname.split('/').slice(0, -1).join('/')
      router.push(newPathname)
      router.refresh()

      return toast({
        description: 'Your post has been published.',
      })
    },
  })

  const initializeEditor = useCallback(async () => {
    const EditorJS = (await import('@editorjs/editorjs')).default
    const Header = (await import('@editorjs/header')).default
    const Embed = (await import('@editorjs/embed')).default
    const Table = (await import('@editorjs/table')).default
    const List = (await import('@editorjs/list')).default
    const Code = (await import('@editorjs/code')).default
    const LinkTool = (await import('@editorjs/link')).default
    const InlineCode = (await import('@editorjs/inline-code')).default
    const ImageTool = (await import('@editorjs/image')).default

    if (!ref.current) {
      const editor = new EditorJS({
        holder: 'editor',
        onReady() {
          ref.current = editor
        },
        placeholder: 'Type here to write your post...',
        inlineToolbar: true,
        data: { blocks: [] },
        tools: {
          header: Header,
          linkTool: {
            class: LinkTool,
            config: {
              endpoint: '/api/link',
            },
          },
          image: {
            class: ImageTool,
            config: {
              uploader: {
                async uploadByFile(file: File) {
                  const [res] = await uploadFiles('imageUploader', {
                    files: [file],
                  })

                  return {
                    success: 1,
                    file: {
                      url: res.url,
                    },
                  }
                },
              },
            },
          },
          list: List,
          code: Code,
          inlineCode: InlineCode,
          table: Table,
          embed: Embed,
        },
      })
    }
  }, [])

  useEffect(() => {
    if (Object.keys(errors).length) {
      for (const [_key, value] of Object.entries(errors)) {
        toast({
          title: 'Something went wrong.',
          description: (value as { message: string }).message,
          variant: 'destructive',
        })
      }
    }
  }, [errors])

  useEffect(() => {
    if (typeof window !== 'undefined') {
      setIsMounted(true)
    }
  }, [])

  useEffect(() => {
    const init = async () => {
      await initializeEditor()

      setTimeout(() => {
        _titleRef?.current?.focus()
      }, 0)
    }

    if (isMounted) {
      init()

      return () => {
        ref.current?.destroy()
        ref.current = undefined
      }
    }
  }, [isMounted, initializeEditor])

  async function onSubmit(data: FormData) {
    const blocks = await ref.current?.save()

    const payload: PostCreationRequest = {
      title: data.title,
      content: blocks,
      subredditId: selectedSubreddit || null, // 🌍 global support
    }

    createPost(payload)
  }

  if (!isMounted) {
    return null
  }

  const { ref: titleRef, ...rest } = register('title')

  return (
    <div className='w-full p-4 bg-zinc-50 rounded-lg border border-zinc-200'>
      <form
        id='subreddit-post-form'
        className='w-full'
        onSubmit={handleSubmit(onSubmit)}>
        
        <div className='prose prose-stone dark:prose-invert'>

          {/* 📢 Publishing Option Selector */}
          <div className='flex flex-col gap-2 mb-6 w-full not-prose border-b border-zinc-200 pb-5'>
            <span className='text-xs font-semibold uppercase tracking-wider text-zinc-500'>
              Publish To
            </span>
            <div className='flex gap-3 flex-wrap'>
              <button
                type='button'
                onClick={() => setSelectedSubreddit('')}
                className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold border transition-all duration-200 select-none ${
                  selectedSubreddit === ''
                    ? 'bg-indigo-600 border-indigo-600 text-white shadow-sm shadow-indigo-600/10'
                    : 'bg-white border-zinc-200 text-zinc-700 hover:bg-zinc-50'
                }`}
              >
                🌍 Global Feed Only
              </button>
              <button
                type='button'
                onClick={() => {
                  if (subreddits.length > 0 && !selectedSubreddit) {
                    setSelectedSubreddit(subreddits[0].id)
                  }
                }}
                className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold border transition-all duration-200 select-none ${
                  selectedSubreddit !== ''
                    ? 'bg-indigo-600 border-indigo-600 text-white shadow-sm shadow-indigo-600/10'
                    : 'bg-white border-zinc-200 text-zinc-700 hover:bg-zinc-50'
                }`}
              >
                🧑‍🤝‍🧑 Post in a Community (Following Feed)
              </button>

              {/* Direct Image Upload Button */}
              <div className='relative ml-auto'>
                <input
                  id='direct-image-upload'
                  type='file'
                  accept='image/*'
                  className='hidden'
                  onChange={handleImageUpload}
                  disabled={isUploadingImage}
                />
                <label
                  htmlFor='direct-image-upload'
                  className='flex items-center gap-2 cursor-pointer border border-zinc-200 hover:border-zinc-300 bg-white hover:bg-zinc-50 px-3 py-2 rounded-lg text-sm font-medium transition-colors text-zinc-700 select-none'
                >
                  {isUploadingImage ? (
                    <>
                      <Loader2 className='h-4 w-4 animate-spin text-indigo-600' />
                      <span className='text-zinc-600'>Uploading...</span>
                    </>
                  ) : (
                    <>
                      <ImagePlus className='h-4 w-4 text-indigo-600' />
                      <span className='text-zinc-600'>Add Picture</span>
                    </>
                  )}
                </label>
              </div>
            </div>
            
            {selectedSubreddit !== '' && (
              <div className='flex items-center gap-3 mt-3 animate-in fade-in slide-in-from-top-1 duration-200 flex-wrap'>
                <select
                  className='border border-zinc-200 p-2.5 w-full max-w-[240px] rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-600/20 focus:border-indigo-600'
                  value={selectedSubreddit}
                  onChange={(e) => setSelectedSubreddit(e.target.value)}
                >
                  {subreddits.map((sub) => (
                    <option key={sub.id} value={sub.id}>
                      r/{sub.name}
                    </option>
                  ))}
                </select>
                <span className='text-xs text-zinc-500 font-medium'>
                  Visible on the community board and in the &quot;Following&quot; feed of community members.
                </span>
              </div>
            )}
            {selectedSubreddit === '' && (
              <span className='text-xs text-zinc-500 mt-2 font-medium animate-in fade-in duration-200'>
                Visible only on the global feed timeline. It won&apos;t belong to any specific community.
              </span>
            )}
          </div>

          {/* Title */}
          <TextareaAutosize
            ref={(e) => {
              titleRef(e)
              // @ts-ignore
              _titleRef.current = e
            }}
            {...rest}
            placeholder='Title'
            className='w-full resize-none appearance-none overflow-hidden bg-transparent text-5xl font-bold focus:outline-none'
          />

          {/* Editor */}
          <div id='editor' className='min-h-[500px]' />

          <p className='text-sm text-gray-500'>
            Use{' '}
            <kbd className='rounded-md border bg-muted px-1 text-xs uppercase'>
              Tab
            </kbd>{' '}
            to open the command menu.
          </p>
        </div>
      </form>
    </div>
  )
}