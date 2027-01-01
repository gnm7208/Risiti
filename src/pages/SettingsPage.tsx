import { Download, FolderOpen, Smartphone } from 'lucide-react'
import { useRef, useState, type ReactNode } from 'react'
import { Button, secondary } from '../components/Button'
import { ConfirmButton } from '../components/ConfirmButton'
import { Field } from '../components/Field'
import { Pills } from '../components/Pills'
import { openBook, useBook } from '../hooks/useBook'
import { useTitle } from '../hooks/useTitle'
import { emptyBook, parsePin, type Book } from '../lib/book'
import { dayKey, dayName } from '../lib/dates'
import { createBackup, downloadFile, readBackup, type Backup } from '../lib/files'
import { install, useInstallState } from '../lib/install'
import { useOffline } from '../lib/offline'
import { count } from '../lib/rules'
import { changeSettings, defaultSettings, settingsStore, useSettings } from '../lib/settings'

const Section = ({ title, children }: { title: string; children: ReactNode }) => (
  <section className="border-t border-line py-7">
    <h2 className="text-2xl font-bold">{title}</h2>
    <div className="mt-4 space-y-6">{children}</div>
  </section>
)

const size = ({ suppliers, payments }: Book) => `${count(suppliers.length, 'supplier', 'suppliers')} and ${count(payments.length, 'payment', 'payments')}`

/** Saved once it is a whole PIN, or empty. */
function PinField() {
  const { pin } = useSettings()
  const [typed, setTyped] = useState(pin)
  const [left, setLeft] = useState(false)
  const wrong = typed.trim() !== '' && !parsePin(typed)
  return (
    <Field
      label="Your KRA PIN"
      hint="A letter, nine digits and a letter."
      value={typed}
      maxLength={20}
      autoComplete="off"
      autoCapitalize="characters"
      onChange={(event) => {
        setTyped(event.target.value)
        const next = parsePin(event.target.value)
        if (next || !event.target.value.trim()) changeSettings({ pin: next ?? '' })
      }}
      onBlur={() => setLeft(true)}
      error={left && wrong ? 'That is not a KRA PIN, so it is not saved' : undefined}
    />
  )
}

export function SettingsPage() {
  useTitle('Settings')
  const book = useBook()
  const settings = useSettings()
  const offline = useOffline()
  const installState = useInstallState()
  const file = useRef<HTMLInputElement>(null)
  const replace = useRef<HTMLDialogElement>(null)
  const [backup, setBackup] = useState<Backup>()
  const [message, setMessage] = useState<{ ok: boolean; text: string }>()
  const empty = book.suppliers.length === 0 && book.payments.length === 0

  function restore(chosen: Backup) {
    openBook(chosen.book)
    settingsStore.update(() => chosen.settings)
    setMessage({ ok: true, text: 'The backup is open. These are now your records.' })
  }

  async function openFile(chosen: File) {
    const found = readBackup(await chosen.text())
    if (!found) setMessage({ ok: false, text: 'That is not a Risiti backup.' })
    else if (empty) restore(found)
    else {
      setBackup(found)
      replace.current?.showModal()
    }
  }

  return (
    <main className="mx-auto max-w-2xl px-5 pt-7 pb-14">
      <h1 className="mb-6 text-4xl font-extrabold">Settings</h1>

      <Section title="Your business">
        <p className="text-muted">These go in the message to your suppliers, so they know whose invoice to make.</p>
        <Field label="Name of the business" maxLength={60} value={settings.businessName} onChange={(event) => changeSettings({ businessName: event.target.value })} autoComplete="organization" />
        <PinField />
        <Pills legend="Write messages in" name="language" value={settings.language} options={[{ value: 'en', label: 'English' }, { value: 'sw', label: 'Kiswahili' }]} onChange={(language) => changeSettings({ language })} />
      </Section>

      <Section title="What KRA wants">
        <div className="space-y-3 text-muted">
          <p>From 1 January 2026, KRA checks the income and costs on tax returns against eTIMS, starting with returns for 2025. A cost with no eTIMS invoice may be refused, and you would pay tax on that money.</p>
          <p>Check that an invoice is real by scanning its QR code, or with the invoice number checker on iTax.</p>
          <p>If you pay turnover tax, you pay on sales and do not claim costs, so ask your accountant whether you need this.</p>
          <p>Risiti is not tax advice, and KRA did not make it.</p>
          <p className="flex flex-wrap gap-x-5">
            <a href="https://www.kra.go.ke/news-center/public-notices/2323-validation-of-income-and-expenses-in-the-income-tax-returns" target="_blank" rel="noreferrer" className="font-semibold text-accent-text underline">KRA’s notice</a>
            <a href="https://www.kra.go.ke/business/etims-electronic-tax-invoice-management-system/learn-about-etims/what-is-etims" target="_blank" rel="noreferrer" className="font-semibold text-accent-text underline">Costs that need no invoice</a>
          </p>
        </div>
      </Section>

      <Section title="Backup">
        <p className="text-muted">
          Your records are only on this device. Save a backup now and then, and keep it somewhere else. It holds your suppliers’ names
          and what you paid them, so keep it private.{settings.backedUp && ` The last one was on ${dayName(settings.backedUp)}.`}
        </p>
        <div className="flex flex-wrap gap-3">
          <Button
            onClick={() => {
              const now = new Date()
              downloadFile(`risiti-backup-${dayKey(now)}.json`, createBackup({ book, settings }, now), 'application/json')
              changeSettings({ backedUp: dayKey(now) })
              setMessage({ ok: true, text: 'Backup saved to your downloads.' })
            }}
          >
            <Download aria-hidden className="size-5" /> Save a backup
          </Button>
          <button type="button" onClick={() => file.current?.click()} className={secondary}>
            <FolderOpen aria-hidden className="size-5" /> Open a backup
          </button>
          <input
            ref={file}
            type="file"
            accept=".json,application/json"
            aria-label="Choose a backup file"
            hidden
            onChange={(event) => {
              const chosen = event.target.files?.[0]
              event.target.value = ''
              if (chosen) void openFile(chosen)
            }}
          />
        </div>
        {message && (
          <p role={message.ok ? 'status' : 'alert'} className={`rounded-xl px-4 py-3 font-medium ${message.ok ? 'bg-good-bg text-good' : 'bg-bad-bg text-bad'}`}>{message.text}</p>
        )}
        <dialog ref={replace} aria-labelledby="replace-title" className="m-auto w-[min(26rem,calc(100vw-2.5rem))] rounded-3xl bg-surface p-6 text-ink backdrop:bg-black/50">
          <h2 id="replace-title" className="text-2xl font-bold">Replace your records?</h2>
          <p className="mt-2 text-muted">
            The backup has {backup && size(backup.book)}. What is on this device now, with {size(book)}, will be replaced.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Button onClick={() => replace.current?.close()} className="flex-auto">Keep mine</Button>
            <button
              type="button"
              className={`${secondary} flex-auto text-bad`}
              onClick={() => {
                replace.current?.close()
                if (backup) restore(backup)
              }}
            >
              Replace it
            </button>
          </div>
        </dialog>
      </Section>

      <Section title="App">
        <Pills
          legend="Look"
          name="look"
          value={settings.look}
          options={[{ value: 'classic', label: 'Classic' }, { value: 'carbon', label: 'Carbon copy' }]}
          onChange={(look) => changeSettings({ look })}
        />
        <Pills
          legend="Colours"
          name="theme"
          value={settings.theme}
          options={[{ value: 'system', label: 'Same as my device' }, { value: 'light', label: 'Light' }, { value: 'dark', label: 'Dark' }]}
          onChange={(theme) => changeSettings({ theme })}
        />
        <div>
          <h3 className="text-lg font-semibold">Install</h3>
          <p className="text-muted">
            {
              {
                installed: 'Risiti is installed on this device.',
                ready: 'Add Risiti to your apps, so it opens like any other.',
                ios: 'In Safari, press Share, then Add to Home Screen.',
                manual: 'Open your browser menu and look for Install or Add to Home screen.',
              }[installState]
            }
          </p>
          {installState === 'ready' && (
            <button type="button" onClick={() => void install()} className={`${secondary} mt-3`}>
              <Smartphone aria-hidden className="size-5" /> Install Risiti
            </button>
          )}
        </div>
        <p className="text-muted">
          {offline === 'ready' || offline === 'updated' ? 'Ready to use without internet.' : offline === 'preparing' ? 'Getting ready to work without internet.' : 'Working without internet is not available in this browser.'}{' '}
          Version {__APP_VERSION__}.
        </p>
      </Section>

      <Section title="Delete">
        <p className="text-muted">This clears every supplier and payment from this device. Backups you saved are not touched.</p>
        <ConfirmButton
          label="Delete everything"
          title="Delete everything?"
          text={`${size(book)} will be deleted. This cannot be undone.`}
          confirm="Delete everything"
          onConfirm={() => {
            openBook(emptyBook)
                    settingsStore.update(() => defaultSettings)
            setMessage(undefined)
          }}
        />
      </Section>
    </main>
  )
}
