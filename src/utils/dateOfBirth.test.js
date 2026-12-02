import { describe, expect, it } from 'vitest'
import {
  getAdultEligibilityCutoff,
  getEligibleBirthYears,
  isAdultDateOfBirth,
} from './dateOfBirth'

describe('date of birth eligibility', () => {
  it('includes the exact date 18 years before today', () => {
    const today = new Date(2026, 11, 2, 12)

    expect(isAdultDateOfBirth('2008-12-02', today)).toBe(true)
    expect(isAdultDateOfBirth('2008-12-03', today)).toBe(false)
  })

  it('clamps a leap-day cutoff to the last day of the target month', () => {
    const cutoff = getAdultEligibilityCutoff(new Date(2028, 1, 29, 12))

    expect(cutoff.getFullYear()).toBe(2010)
    expect(cutoff.getMonth()).toBe(1)
    expect(cutoff.getDate()).toBe(28)
    expect(isAdultDateOfBirth('2010-02-28', new Date(2028, 1, 29, 12))).toBe(true)
  })

  it('does not offer birth years later than the adult cutoff year', () => {
    const years = getEligibleBirthYears(new Date(2026, 11, 2, 12))

    expect(years[0]).toBe(2008)
    expect(years).not.toContain(2009)
  })

  it('recalculates the cutoff year from the current date', () => {
    const years = getEligibleBirthYears(new Date(2027, 0, 1, 12))

    expect(years[0]).toBe(2009)
  })
})
