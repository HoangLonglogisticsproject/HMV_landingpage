import { useId, useMemo, useRef, useState } from "react"
import { flushSync } from "react-dom"
import { CheckIcon, ChevronDownIcon, GlobeIcon } from "lucide-react"
import { Popover } from "radix-ui"
import flags from "react-phone-number-input/flags"
import PhoneNumberInput, {
  formatPhoneNumberIntl,
  getCountries,
  getCountryCallingCode,
  isPossiblePhoneNumber,
  parsePhoneNumber,
} from "react-phone-number-input/min"

import { cn } from "@/lib/utils"
import { CONTROL } from "./control"
import { Input } from "./input"

// A phone number with the dialling code of its country: react-phone-number-input in the look of the other controls, its
// countries in a list that can be searched. About 100 kB (gzip) of numbering plans and flags, so a form loads it on its own
// (features/inquiries/PhoneField.jsx), in the browser only: the names of the countries and the first one are the browser's.

/** First in the list: Vietnam and the markets of HMV's trade corridors. The others follow by name. */
const FIRST = ["VN", "KH", "CN", "KR", "JP", "US", "..."]
const TEXT = {
  en: { country: "Country calling code", choose: "Choose a country", code: "Country", search: "Search by country or code", none: "No country found", full: "International number:" },
  vi: { country: "Mã vùng quốc gia", choose: "Chọn quốc gia", code: "Quốc gia", search: "Tìm theo tên nước hoặc mã", none: "Không tìm thấy quốc gia", full: "Số quốc tế:" },
}

// Where the computer's clock is set, for the time zones that are one country's and where HMV trades. Never the language of the
// page or of the browser, which many countries share; any other zone starts on no country, so the buyer chooses it.
const ZONES = {
  "Asia/Ho_Chi_Minh": "VN", "Asia/Saigon": "VN", "Asia/Phnom_Penh": "KH", "Asia/Shanghai": "CN", "Asia/Hong_Kong": "HK", "Asia/Taipei": "TW",
  "Asia/Seoul": "KR", "Asia/Tokyo": "JP", "Asia/Singapore": "SG", "Asia/Kuala_Lumpur": "MY", "Asia/Jakarta": "ID", "Asia/Manila": "PH",
  "Asia/Kolkata": "IN", "Asia/Calcutta": "IN", "Asia/Dubai": "AE",
}
const firstCountry = () => ZONES[Intl.DateTimeFormat().resolvedOptions().timeZone]

/** Without accents or case: "han quoc" finds "Hàn Quốc". */
const plain = (text) => text.normalize("NFD").replace(/\p{M}/gu, "").replace(/đ/gi, "d").toLowerCase()
/** Digits typed with no country to read them in: kept as typed, without the "+" of an international number. */
const isOpen = (number) => !!number && !number.startsWith("+")
const possible = (number) => !!number && isPossiblePhoneNumber(number)

function Flag({ country }) {
  const Svg = flags[country]
  return (
    <span aria-hidden="true" className="w-6 shrink-0 overflow-hidden rounded-[3px] ring-1 ring-ink/10 [&_svg]:block [&_svg]:w-full">
      {Svg && <Svg title="" />}
    </span>
  )
}

/** The countries, narrowed by what is typed: a name (in the page's language or in English) or a code. Arrows, Enter, Escape. */
function CountryList({ value, options, words, text, onPick }) {
  const id = useId()
  const [query, setQuery] = useState("")
  const [active, setActive] = useState(0)
  const list = useRef(/** @type {HTMLDivElement | null} */ (null))
  const wanted = plain(query.trim()).replace(/^(\+|00)(?=\d)/, "")
  const digits = /^\d+$/.test(wanted)
  // The library's own "no country" entry has no value: without that entry it would choose the first country by itself.
  const found = options.filter(({ value: country }) => country && (digits ? getCountryCallingCode(country).startsWith(wanted) : words[country].includes(wanted)))
  const go = (index) => {
    setActive(index)
    list.current?.children[index]?.scrollIntoView({ block: "nearest" })
  }
  const onKeyDown = (event) => {
    if (event.key === "Enter") {
      // Never the form's own submission.
      event.preventDefault()
      if (found[active]) onPick(found[active].value)
      return
    }
    const step = { ArrowDown: 1, ArrowUp: -1 }[event.key]
    if (!step || !found.length) return
    event.preventDefault()
    go((active + step + found.length) % found.length)
  }
  return (
    <>
      <div className="border-b border-border p-2">
        <Input
          role="combobox"
          aria-label={text.search}
          aria-expanded="true"
          aria-controls={id}
          aria-activedescendant={found[active] && `${id}-${found[active].value}`}
          autoComplete="off"
          placeholder={text.search}
          className="h-11"
          value={query}
          onChange={(event) => {
            setQuery(event.target.value)
            go(0)
          }}
          onKeyDown={onKeyDown}
        />
      </div>
      {/* Buttons, so that a choice made on the option itself (a screen reader's, a switch's) works as well as the search box's. */}
      <div ref={list} id={id} role="listbox" aria-label={text.country} className="min-h-0 overflow-y-auto overscroll-contain p-1">
        {found.map(({ value: country, label }, i) => (
          <button
            key={country}
            type="button"
            tabIndex={-1}
            id={`${id}-${country}`}
            role="option"
            aria-selected={country === value}
            className={cn("flex min-h-11 w-full cursor-pointer items-center gap-3 rounded-md px-2.5 py-2 text-left text-[15px] text-ink outline-none focus-visible:ring-3 focus-visible:ring-ring/50", i === active ? "bg-sky" : "hover:bg-sky/60")}
            onClick={() => onPick(country)}
          >
            <Flag country={country} />
            <span className="min-w-0 flex-1">{label}</span>
            {country === value && <CheckIcon className="size-4 text-brand" aria-hidden="true" />}
            <span className="text-ink-muted">+{getCountryCallingCode(country)}</span>
          </button>
        ))}
      </div>
      {/* Always there: a live region is announced when its words change, not when it appears with them. */}
      <p aria-live="polite" className={cn("text-sm text-ink-muted", !found.length && "px-4 pt-1 pb-4")}>{!found.length && text.none}</p>
    </>
  )
}

/** The country before the number: its flag and code, opening the list. */
function CountrySelect({ value, options, onChange, disabled, onFocus, onBlur, text, words, beforePick }) {
  const [open, setOpen] = useState(false)
  const picked = useRef(false)
  const label = options.find((option) => option.value === value)?.label
  const pick = (country) => {
    picked.current = true
    setOpen(false)
    beforePick(country, onChange)
  }
  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Popover.Trigger
        type="button"
        data-slot="phone-country"
        disabled={disabled}
        onFocus={onFocus}
        onBlur={onBlur}
        aria-label={value ? `${text.country}: ${label} +${getCountryCallingCode(value)}` : `${text.country}: ${text.choose}`}
        className="flex h-12 shrink-0 cursor-pointer items-center gap-1.5 rounded-l-lg border border-r-0 border-input bg-sky/60 pr-2 pl-3 text-base text-ink outline-none hover:bg-sky focus-visible:z-10 focus-visible:border-ring focus-visible:ring-4 focus-visible:ring-ring/20 disabled:opacity-60"
      >
        {value ? <Flag country={value} /> : <GlobeIcon className="size-5 text-muted-foreground" aria-hidden="true" />}
        {value ? `+${getCountryCallingCode(value)}` : <span className="text-sm font-medium">{text.code}</span>}
        <ChevronDownIcon className="size-4 text-muted-foreground" aria-hidden="true" />
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          align="start"
          sideOffset={6}
          collisionPadding={12}
          className="z-[1200] flex max-h-[min(22rem,var(--radix-popover-content-available-height))] w-[min(20rem,calc(100vw-1.5rem))] flex-col overflow-hidden rounded-xl border border-border bg-white shadow-xl"
          onCloseAutoFocus={(event) => {
            // After a choice the number is next; the library has given it the focus.
            if (picked.current) event.preventDefault()
            picked.current = false
          }}
        >
          <CountryList value={value} options={options} words={words} text={text} onPick={pick} />
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  )
}

/**
 * `value`: the international number ("+84912345678"), '' for none; typed with or without its country code. Digits without a country
 * yet are the value as typed ("13800138000"). `onChange(value, possible)`: `possible` is false for these, and for a number whose
 * length no line of its country has. The other props go to the number's input.
 * @param {{ lang: 'en' | 'vi', value: string, onChange: (value: string, possible: boolean) => void, className?: string, [prop: string]: any }} props
 */
function PhoneInput({ lang, value, onChange, className, ...props }) {
  const input = useRef(/** @type {HTMLInputElement | null} */ (null))
  const text = TEXT[lang]
  const { labels, words } = useMemo(() => {
    const [names, english] = [lang, "en"].map((locale) => new Intl.DisplayNames([locale], { type: "region" }))
    const codes = getCountries()
    return {
      labels: Object.fromEntries(codes.map((code) => [code, names.of(code)])),
      words: Object.fromEntries(codes.map((code) => [code, plain(`${names.of(code)} ${english.of(code)} ${code}`)])),
    }
  }, [lang])
  const [defaultCountry] = useState(firstCountry)
  // Without a country the library puts a "+" before any digits and reads them as an international number: the Chinese
  // 13800138000 as one of the United States. So what the buyer typed is told from what the library made of it:
  // 'international' (their own "+"), 'national' (digits, in the country shown) or 'open' (digits and no country yet).
  const typed = useRef(/** @type {'' | 'international' | 'national' | 'open'} */ (isOpen(value) ? "open" : ""))
  const settled = useRef(!isOpen(value) && Boolean(defaultCountry || value))
  const read = (raw, data) => {
    if (!raw) {
      // An international number erased takes its country with it (the library's rule).
      if (typed.current === "international") settled.current = Boolean(defaultCountry)
      typed.current = ""
    } else if (!raw.startsWith("+")) typed.current = settled.current ? "national" : "open"
    else if (typed.current !== "open" || data?.trim().startsWith("+")) typed.current = "international"
  }
  // An open number is no one's yet: never complete, so the form asks for the country instead of sending a guess.
  const change = (next) => {
    if (next && typed.current === "open") onChange(next.slice(1), false)
    else onChange(next ?? "", !next || possible(next))
  }

  // The first country chosen says whose digits an open number's are. Any later change, and one to a number typed with its
  // own code, is the library's.
  const beforePick = (country, pickCountry) => {
    const digits = typed.current === "open" ? input.current?.value.replace(/\D/g, "") : ""
    settled.current = true
    if (digits) typed.current = "national"
    // The library reports the change once it is on screen: ours comes after it.
    flushSync(() => pickCountry(country))
    const number = digits && parsePhoneNumber(digits.replace(/^00/, "+"), country)?.number
    if (number) change(number)
  }
  return (
    <>
      <PhoneNumberInput
        ref={input}
        autoComplete="tel"
        {...props}
        className="flex min-w-0"
        numberInputProps={{
          className: cn(CONTROL, "h-12 flex-1 rounded-l-none", className),
          onInputCapture: (event) => read(event.currentTarget.value.trim(), event.nativeEvent.data),
          onPasteCapture: (event) => {
            if (event.clipboardData.getData("text").trim().startsWith("+")) typed.current = "international"
          },
        }}
        inputComponent={Input}
        countrySelectComponent={CountrySelect}
        countrySelectProps={{ text, words, beforePick }}
        countryOptionsOrder={FIRST}
        initialValueFormat="national"
        labels={labels}
        locales={lang}
        defaultCountry={defaultCountry}
        value={isOpen(value) ? `+${value}` : value || undefined}
        onChange={change}
      />
      {!isOpen(value) && possible(value) && <p className="text-[13px] text-ink-muted">{text.full} <span className="font-semibold whitespace-nowrap text-ink">{formatPhoneNumberIntl(value)}</span></p>}
    </>
  )
}

export { PhoneInput }
