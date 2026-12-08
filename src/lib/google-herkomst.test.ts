import { describe, expect, it } from 'vitest'

import { isGoogleZoekdomein, isZoekmachineZoekdomein } from './google-herkomst'

describe('isGoogleZoekdomein', () => {
  it('herkent google.com', () => {
    expect(isGoogleZoekdomein('google.com')).toBe(true)
  })

  it('herkent een Google-domein met een landcode', () => {
    expect(isGoogleZoekdomein('google.nl')).toBe(true)
    expect(isGoogleZoekdomein('google.de')).toBe(true)
  })

  it('herkent een Google-domein met een dubbel TLD', () => {
    expect(isGoogleZoekdomein('google.co.uk')).toBe(true)
    expect(isGoogleZoekdomein('google.com.au')).toBe(true)
  })

  it('wijst een ander domein af dat met "google" begint', () => {
    expect(isGoogleZoekdomein('googleadservices.com')).toBe(false)
    expect(isGoogleZoekdomein('googleusercontent.com')).toBe(false)
  })

  it('wijst een vals verlengd domein af', () => {
    expect(isGoogleZoekdomein('google.com.voorbeeld.nl')).toBe(false)
  })

  it('wijst chatgpt en lege verwijzers af', () => {
    expect(isGoogleZoekdomein('chatgpt.com')).toBe(false)
    expect(isGoogleZoekdomein(null)).toBe(false)
  })
})

describe('isZoekmachineZoekdomein', () => {
  it('herkent Google, Bing, Ecosia en DuckDuckGo', () => {
    expect(isZoekmachineZoekdomein('google.nl')).toBe(true)
    expect(isZoekmachineZoekdomein('bing.com')).toBe(true)
    expect(isZoekmachineZoekdomein('ecosia.org')).toBe(true)
    expect(isZoekmachineZoekdomein('duckduckgo.com')).toBe(true)
  })

  it('wijst een ander domein af dat met "bing" begint', () => {
    expect(isZoekmachineZoekdomein('bingo.com')).toBe(false)
    expect(isZoekmachineZoekdomein('bingewatch.com')).toBe(false)
  })

  it('wijst Ecosia met een andere TLD af', () => {
    expect(isZoekmachineZoekdomein('ecosia.com')).toBe(false)
  })

  it('wijst DuckDuckGo met een andere TLD of een ander domein af', () => {
    expect(isZoekmachineZoekdomein('duckduckgo.org')).toBe(false)
    expect(isZoekmachineZoekdomein('duckduckgolookalike.com')).toBe(false)
  })

  it('wijst chatgpt en lege verwijzers af', () => {
    expect(isZoekmachineZoekdomein('chatgpt.com')).toBe(false)
    expect(isZoekmachineZoekdomein(null)).toBe(false)
  })
})
