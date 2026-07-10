'use client'

import { useEffect, useState } from 'react'
import type { FanPrefs } from '@/types'
import { getPrefs } from '@/lib/storage'
import { Setup } from '@/components/Setup'
import { Home } from '@/components/Home'

export default function Page() {
  const [mounted, setMounted] = useState(false)
  const [prefs, setPrefs] = useState<FanPrefs | null>(null)
  const [isEditing, setIsEditing] = useState(false)

  useEffect(() => {
    setPrefs(getPrefs())
    setMounted(true)
  }, [])

  if (!mounted) return null

  if (!prefs || isEditing) {
    return (
      <Setup
        initialPrefs={prefs ?? undefined}
        onComplete={(next) => {
          setPrefs(next)
          setIsEditing(false)
        }}
      />
    )
  }

  return <Home prefs={prefs} onChangeMatch={() => setIsEditing(true)} />
}
