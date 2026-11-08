import { describe, expect, it } from 'vitest'
import { generatedUserIdentifierFields } from './generated-user-fields'

describe('generated user identifier fields', () => {
  it('lets the database generate them instead of requiring client input', () => {
    expect(generatedUserIdentifierFields).toEqual({
      userId: { type: 'string', required: false, input: false },
      camlifeId: { type: 'string', required: false, input: false },
    })
  })
})
