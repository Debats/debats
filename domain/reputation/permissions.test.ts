import { describe, it, expect } from 'vitest'
import {
  Rank,
  getRank,
  rankThreshold,
  requiredRank,
  canPerform,
  reputationReward,
  Action,
  RewardableAction,
} from './permissions'

describe('Reputation System', () => {
  describe('getRank', () => {
    it('should return Sophiste for negative reputation', () => {
      expect(getRank(-100)).toBe(Rank.Sophiste)
    })

    it('should return Meteque for 0 reputation', () => {
      expect(getRank(0)).toBe(Rank.Meteque)
    })

    it('should return Meteque for reputation below Eloquent threshold', () => {
      expect(getRank(999)).toBe(Rank.Meteque)
    })

    it('should return Eloquent at 1000 reputation', () => {
      expect(getRank(1000)).toBe(Rank.Eloquent)
    })

    it('should return Eloquent for reputation below Idealiste threshold', () => {
      expect(getRank(9999)).toBe(Rank.Eloquent)
    })

    it('should return Idealiste at 10000 reputation', () => {
      expect(getRank(10000)).toBe(Rank.Idealiste)
    })

    it('should return Idealiste for reputation below Fondateur threshold', () => {
      expect(getRank(999999)).toBe(Rank.Idealiste)
    })

    it('should return Fondateur at 1000000 reputation', () => {
      expect(getRank(1000000)).toBe(Rank.Fondateur)
    })
  })

  describe('canPerform', () => {
    describe('actions available to Sophiste and Meteque (new users)', () => {
      const newUserActions: Action[] = ['add_statement', 'add_position']

      for (const action of newUserActions) {
        it(`should allow ${action} for Sophiste (-400)`, () => {
          expect(canPerform(-400, action)).toBe(true)
        })

        it(`should allow ${action} for Meteque (0)`, () => {
          expect(canPerform(0, action)).toBe(true)
        })
      }
    })

    describe('reviewing what others added, open to every account in good standing', () => {
      const reviewActions: Action[] = ['confirm_entity', 'flag_entity']

      for (const action of reviewActions) {
        it(`should deny ${action} for Sophiste (-1)`, () => {
          expect(canPerform(-1, action)).toBe(false)
        })

        it(`should allow ${action} for Meteque (0)`, () => {
          expect(canPerform(0, action)).toBe(true)
        })
      }
    })

    describe('actions requiring Eloquent rank (1000+)', () => {
      const eloquentActions: Action[] = [
        'add_argument',
        'add_subject',
        'add_personality',
        'invite_user',
      ]

      for (const action of eloquentActions) {
        it(`should deny ${action} for Meteque (999)`, () => {
          expect(canPerform(999, action)).toBe(false)
        })

        it(`should allow ${action} for Eloquent (1000)`, () => {
          expect(canPerform(1000, action)).toBe(true)
        })
      }
    })

    describe('actions requiring Idealiste rank (10000+)', () => {
      const idealisteActions: Action[] = [
        'delete_minor_subject',
        'merge_subjects',
        'move_position',
        'delete_minor_personality',
        'delete_argument',
        'delete_position',
        'edit_argument',
        'edit_subject',
        'edit_personality',
        'edit_statement',
        'edit_position',
        'settle_flag',
      ]

      for (const action of idealisteActions) {
        it(`should deny ${action} for Eloquent (9999)`, () => {
          expect(canPerform(9999, action)).toBe(false)
        })

        it(`should allow ${action} for Idealiste (10000)`, () => {
          expect(canPerform(10000, action)).toBe(true)
        })
      }
    })

    describe('actions requiring Fondateur rank (1000000+)', () => {
      const fondateurActions: Action[] = [
        'delete_major_subject',
        'delete_major_personality',
        'admin',
      ]

      for (const action of fondateurActions) {
        it(`should deny ${action} for Idealiste (999999)`, () => {
          expect(canPerform(999999, action)).toBe(false)
        })

        it(`should allow ${action} for Fondateur (1000000)`, () => {
          expect(canPerform(1000000, action)).toBe(true)
        })
      }
    })
  })

  describe('rankThreshold', () => {
    it('costs nothing to be Sophiste or Métèque: one is where you start, the other where you fall', () => {
      expect(rankThreshold(Rank.Sophiste)).toBe(0)
      expect(rankThreshold(Rank.Meteque)).toBe(0)
    })

    it('gives the reputation each earned rank demands', () => {
      expect(rankThreshold(Rank.Eloquent)).toBe(1000)
      expect(rankThreshold(Rank.Idealiste)).toBe(10000)
      expect(rankThreshold(Rank.Fondateur)).toBe(1000000)
    })

    it('agrees with getRank at the threshold: what a rank costs is what reaches it', () => {
      for (const rank of [Rank.Eloquent, Rank.Idealiste, Rank.Fondateur]) {
        expect(getRank(rankThreshold(rank))).toBe(rank)
      }
    })
  })

  describe('requiredRank', () => {
    it('should return Sophiste for add_statement', () => {
      expect(requiredRank('add_statement')).toBe(Rank.Sophiste)
    })

    it('should return Eloquent for add_subject', () => {
      expect(requiredRank('add_subject')).toBe(Rank.Eloquent)
    })

    it('should return Idealiste for edit_subject', () => {
      expect(requiredRank('edit_subject')).toBe(Rank.Idealiste)
    })

    it('should return Fondateur for delete_major_subject', () => {
      expect(requiredRank('delete_major_subject')).toBe(Rank.Fondateur)
    })
  })

  describe('correcting a flagged entity', () => {
    // An edit may settle the flags open on what it edits (record-correction.ts) without
    // asking for `settle_flag` again: that holds only while every edit takes that rank
    const edits: Action[] = [
      'edit_statement',
      'edit_subject',
      'edit_personality',
      'edit_organisation',
      'edit_position',
      'edit_argument',
    ]

    for (const action of edits) {
      it(`takes the rank that settles flags to ${action}`, () => {
        expect(requiredRank(action)).toBe(requiredRank('settle_flag'))
      })
    }
  })

  describe('reputationReward', () => {
    it('should return 5 for signed_up', () => {
      expect(reputationReward('signed_up')).toBe(5)
    })

    it('should return 50 for added_subject', () => {
      expect(reputationReward('added_subject')).toBe(50)
    })

    it('should return 200 for added_subject_validated', () => {
      expect(reputationReward('added_subject_validated')).toBe(200)
    })

    it('should return 5 for edited_subject', () => {
      expect(reputationReward('edited_subject')).toBe(5)
    })

    it('should return 50 for added_statement_validated', () => {
      expect(reputationReward('added_statement_validated')).toBe(50)
    })

    it('should return 1 for linked_argument_to_statement', () => {
      expect(reputationReward('linked_argument_to_statement')).toBe(1)
    })

    it('should return 1 for a confirmation', () => {
      expect(reputationReward('confirmed_entity')).toBe(1)
    })

    it('should return 50 for a flag a moderator upheld', () => {
      expect(reputationReward('flag_upheld')).toBe(50)
    })

    it('should return 50 for invitation_accepted', () => {
      expect(reputationReward('invitation_accepted')).toBe(50)
    })
  })
})
