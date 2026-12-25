import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import App from './App'
import i18n from './i18n'

afterEach(async () => {
  await act(() => i18n.changeLanguage('ms'))
})

describe('App', () => {
  it('renders the Malay placeholder page by default', () => {
    render(<App />)
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Tunjukkan kiraannya.')
    expect(document.documentElement).toHaveAttribute('dir', 'ltr')
  })

  it('switches to Arabic and flips the document to RTL', async () => {
    render(<App />)
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'العربية' }))
    })
    expect(document.documentElement).toHaveAttribute('dir', 'rtl')
    expect(document.documentElement).toHaveAttribute('lang', 'ar')
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('أظهِر طريقة العدّ.')
  })
})
