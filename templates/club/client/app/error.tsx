'use client'

import { useEffect } from 'react'
import Button from '@/components/Button'

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  useEffect(() => {
    console.error(error)
  }, [error])

  return (
    <main
      style={{
        minHeight: '70vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '4rem 1.5rem',
        background: 'var(--color-paper, #ffffff)',
      }}
    >
      <div style={{ textAlign: 'center', maxWidth: '540px' }}>
        <p
          style={{
            fontSize: '0.875rem',
            fontWeight: 700,
            letterSpacing: '0.1em',
            textTransform: 'uppercase',
            color: 'var(--color-red, #E10600)',
            marginBottom: '0.75rem',
          }}
        >
          Error
        </p>
        <h1
          style={{
            fontSize: '2.5rem',
            fontWeight: 800,
            letterSpacing: '-0.02em',
            color: 'var(--color-ink, #141414)',
            lineHeight: 1.15,
            marginBottom: '1rem',
          }}
        >
          Something went wrong
        </h1>
        <p
          style={{
            fontSize: '1rem',
            lineHeight: 1.6,
            color: '#64748b',
            marginBottom: '2rem',
          }}
        >
          An unexpected error occurred while loading this page. Please try again or return to the homepage.
        </p>
        <div style={{ display: 'inline-flex', gap: '1rem', flexWrap: 'wrap', justifyContent: 'center' }}>
          <Button variant="primary" onClick={() => reset()}>
            Try again
          </Button>
          <Button variant="secondary" as="a" href="/">
            Go to home
          </Button>
        </div>
      </div>
    </main>
  )
}
