'use client'

import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import axios, { AxiosError } from 'axios'
import { useEffect, useState } from 'react'
import { ImagePlus, Loader2, X } from 'lucide-react'

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/Dialog'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Label } from '@/components/ui/Label'
import { Textarea } from '@/components/ui/Textarea'
import { toast } from '@/hooks/use-toast'
import { uploadFiles } from '@/lib/uploadthing'
import { format } from 'date-fns'

const DiscussionValidator = z.object({
  title: z
    .string()
    .min(3, 'Title must be at least 3 characters.')
    .max(100, 'Title cannot exceed 100 characters.'),
  description: z.string().min(10, 'Description must be at least 10 characters.'),
  category: z.string().min(1, 'Please select a category.'),
  date: z.string().min(1, 'Please select a date.'),
  startTime: z.string().min(1, 'Please select a start time.'),
  endTime: z.string().min(1, 'Please select an end time.'),
})

type FormData = z.infer<typeof DiscussionValidator>

interface CreateDiscussionModalProps {
  isOpen: boolean
  onClose: () => void
  initialData?: {
    id: string
    title: string
    description: string
    category: string
    startTime: string
    endTime: string
    bannerImage: string | null
  }
}

const CATEGORIES = [
  'Study',
  'Placements',
  'Mental Health',
  'Coding',
  'General Discussion',
]

export default function CreateDiscussionModal({
  isOpen,
  onClose,
  initialData,
}: CreateDiscussionModalProps) {
  const queryClient = useQueryClient()
  const [bannerUrl, setBannerUrl] = useState<string | null>(null)
  const [isUploading, setIsUploading] = useState(false)

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<FormData>({
    resolver: zodResolver(DiscussionValidator),
    defaultValues: {
      title: '',
      description: '',
      category: 'General Discussion',
      date: '',
      startTime: '',
      endTime: '',
    },
  })

  // Prefill form when editing
  useEffect(() => {
    if (initialData && isOpen) {
      const startDate = new Date(initialData.startTime)
      const endDate = new Date(initialData.endTime)

      reset({
        title: initialData.title,
        description: initialData.description,
        category: initialData.category,
        date: format(startDate, 'yyyy-MM-dd'),
        startTime: format(startDate, 'HH:mm'),
        endTime: format(endDate, 'HH:mm'),
      })
      setBannerUrl(initialData.bannerImage)
    } else if (isOpen) {
      reset({
        title: '',
        description: '',
        category: 'General Discussion',
        date: '',
        startTime: '',
        endTime: '',
      })
      setBannerUrl(null)
    }
  }, [initialData, isOpen, reset])

  // Upload image handler
  const handleBannerUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    setIsUploading(true)
    try {
      const [res] = await uploadFiles('imageUploader', {
        files: [file],
      })
      if (res && res.url) {
        setBannerUrl(res.url)
        toast({
          description: 'Banner image uploaded successfully!',
        })
      }
    } catch (error) {
      toast({
        title: 'Error uploading image',
        description: 'Please try again.',
        variant: 'destructive',
      })
    } finally {
      setIsUploading(false)
    }
  }

  // Mutation for creating or updating
  const { mutate: submitDiscussion, isLoading } = useMutation({
    mutationFn: async (values: any) => {
      if (initialData) {
        // Update
        const { data } = await axios.patch(
          `/api/discussions/${initialData.id}`,
          values
        )
        return data
      } else {
        // Create
        const { data } = await axios.post('/api/discussions', values)
        return data
      }
    },
    onError: (err) => {
      if (err instanceof AxiosError) {
        return toast({
          title: 'Error saving discussion',
          description: err.response?.data?.error || 'Something went wrong.',
          variant: 'destructive',
        })
      }
      toast({
        title: 'Something went wrong.',
        description: 'Failed to save the discussion. Please try again.',
        variant: 'destructive',
      })
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['discussions'])
      if (initialData) {
        queryClient.invalidateQueries(['discussion', initialData.id])
      }
      toast({
        description: initialData
          ? 'Discussion updated successfully!'
          : 'Discussion scheduled successfully!',
      })
      onClose()
    },
  })

  const onSubmit = (data: FormData) => {
    const startDateTime = new Date(`${data.date}T${data.startTime}:00`)
    const endDateTime = new Date(`${data.date}T${data.endTime}:00`)

    if (startDateTime >= endDateTime) {
      return toast({
        title: 'Invalid times',
        description: 'Start time must be before end time.',
        variant: 'destructive',
      })
    }

    const payload = {
      title: data.title,
      description: data.description,
      category: data.category,
      startTime: startDateTime.toISOString(),
      endTime: endDateTime.toISOString(),
      bannerImage: bannerUrl,
    }

    submitDiscussion(payload)
  }

  return (
    <Dialog open={isOpen} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className='bg-white max-w-lg rounded-2xl overflow-hidden shadow-2xl p-6 border border-slate-100 max-h-[90vh] overflow-y-auto z-50'>
        <DialogHeader className='pb-4 border-b border-slate-100'>
          <DialogTitle className='text-xl font-bold text-slate-800 tracking-tight'>
            {initialData ? '✍️ Edit Scheduled Discussion' : '📅 Schedule a New Discussion'}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className='space-y-5 pt-4'>
          {/* Title */}
          <div className='space-y-1.5'>
            <Label htmlFor='title' className='font-semibold text-slate-700 text-xs uppercase tracking-wider'>
              Discussion Title
            </Label>
            <Input
              id='title'
              placeholder='e.g. Placement Preparation Session'
              className='focus-visible:ring-indigo-500/20 focus-visible:ring-2 border-slate-200 rounded-xl'
              {...register('title')}
            />
            {errors.title && (
              <p className='text-xs font-semibold text-red-500 mt-1'>
                {errors.title.message}
              </p>
            )}
          </div>

          {/* Category */}
          <div className='space-y-1.5'>
            <Label htmlFor='category' className='font-semibold text-slate-700 text-xs uppercase tracking-wider'>
              Category
            </Label>
            <select
              id='category'
              className='flex h-10 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-indigo-600/20 focus:border-indigo-600'
              {...register('category')}
            >
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
            {errors.category && (
              <p className='text-xs font-semibold text-red-500 mt-1'>
                {errors.category.message}
              </p>
            )}
          </div>

          {/* Description */}
          <div className='space-y-1.5'>
            <Label htmlFor='description' className='font-semibold text-slate-700 text-xs uppercase tracking-wider'>
              Description / Agenda
            </Label>
            <Textarea
              id='description'
              rows={4}
              placeholder='What will this discussion cover? Add details or guidelines...'
              className='focus-visible:ring-indigo-500/20 focus-visible:ring-2 border-slate-200 rounded-xl resize-none'
              {...register('description')}
            />
            {errors.description && (
              <p className='text-xs font-semibold text-red-500 mt-1'>
                {errors.description.message}
              </p>
            )}
          </div>

          {/* Date and Time Fields */}
          <div className='grid grid-cols-1 sm:grid-cols-3 gap-4'>
            <div className='space-y-1.5'>
              <Label htmlFor='date' className='font-semibold text-slate-700 text-xs uppercase tracking-wider'>
                Date
              </Label>
              <Input
                id='date'
                type='date'
                className='focus-visible:ring-indigo-500/20 focus-visible:ring-2 border-slate-200 rounded-xl'
                {...register('date')}
              />
              {errors.date && (
                <p className='text-xs font-semibold text-red-500 mt-1'>
                  {errors.date.message}
                </p>
              )}
            </div>

            <div className='space-y-1.5'>
              <Label htmlFor='startTime' className='font-semibold text-slate-700 text-xs uppercase tracking-wider'>
                Start Time
              </Label>
              <Input
                id='startTime'
                type='time'
                className='focus-visible:ring-indigo-500/20 focus-visible:ring-2 border-slate-200 rounded-xl'
                {...register('startTime')}
              />
              {errors.startTime && (
                <p className='text-xs font-semibold text-red-500 mt-1'>
                  {errors.startTime.message}
                </p>
              )}
            </div>

            <div className='space-y-1.5'>
              <Label htmlFor='endTime' className='font-semibold text-slate-700 text-xs uppercase tracking-wider'>
                End Time
              </Label>
              <Input
                id='endTime'
                type='time'
                className='focus-visible:ring-indigo-500/20 focus-visible:ring-2 border-slate-200 rounded-xl'
                {...register('endTime')}
              />
              {errors.endTime && (
                <p className='text-xs font-semibold text-red-500 mt-1'>
                  {errors.endTime.message}
                </p>
              )}
            </div>
          </div>

          {/* Banner Image Upload */}
          <div className='space-y-2'>
            <Label className='font-semibold text-slate-700 text-xs uppercase tracking-wider block'>
              Banner Image (Optional)
            </Label>
            
            {bannerUrl ? (
              <div className='relative h-32 rounded-xl overflow-hidden group border border-slate-200 shadow-sm'>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={bannerUrl}
                  alt='Banner preview'
                  className='object-cover w-full h-full'
                />
                <button
                  type='button'
                  onClick={() => setBannerUrl(null)}
                  className='absolute top-2 right-2 p-1.5 rounded-full bg-slate-900/60 hover:bg-slate-900/80 text-white transition-colors'
                >
                  <X className='h-4 w-4' />
                </button>
              </div>
            ) : (
              <div>
                <input
                  id='banner-image-file'
                  type='file'
                  accept='image/*'
                  className='hidden'
                  onChange={handleBannerUpload}
                  disabled={isUploading}
                />
                <label
                  htmlFor='banner-image-file'
                  className='flex flex-col items-center justify-center border-2 border-dashed border-slate-200 hover:border-indigo-400 bg-slate-50 hover:bg-indigo-50/20 cursor-pointer py-6 rounded-xl transition-all duration-200 group text-slate-600'
                >
                  {isUploading ? (
                    <>
                      <Loader2 className='h-6 w-6 animate-spin text-indigo-600' />
                      <span className='text-xs font-semibold mt-2'>Uploading banner...</span>
                    </>
                  ) : (
                    <>
                      <ImagePlus className='h-6 w-6 text-slate-400 group-hover:text-indigo-600 transition-colors' />
                      <span className='text-xs font-semibold mt-2 group-hover:text-indigo-600 transition-colors'>
                        Upload banner image
                      </span >
                      <span className='text-[10px] text-slate-400 mt-1'>Max size: 4MB (JPG, PNG)</span>
                    </>
                  )}
                </label>
              </div>
            )}
          </div>

          {/* Action Buttons */}
          <div className='flex justify-end gap-3 pt-4 border-t border-slate-100'>
            <Button
              type='button'
              variant='subtle'
              onClick={onClose}
              className='rounded-xl font-semibold'
            >
              Cancel
            </Button>
            <Button
              type='submit'
              isLoading={isLoading}
              className='bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-semibold px-5'
            >
              {initialData ? 'Save Changes' : 'Schedule Event'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
