package io.github.frozik.callsfilter.screening

import io.github.frozik.callsfilter.screening.domain.Member
import io.github.frozik.callsfilter.screening.domain.MemberSet
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class MemberSetTest {
  private val members =
    MemberSet(
      listOf(
        Member.Prefix("798650", exact = false),
        Member.Prefix("79161234567", exact = true),
        Member.Number(Regex("^7495\\d{3}4567$")),
      ),
    )

  @Test
  fun coversAPoolsNumbersByTheirPrefix() {
    assertTrue(members.coversByPrefix("79865003848"))
    assertFalse(members.coversByPrefix("79865103848"))
  }

  @Test
  fun coversAnExactNumberAndNoLongerOne() {
    assertTrue(members.coversByPrefix("79161234567"))
    assertFalse(members.coversByPrefix("791612345678"))
  }

  @Test
  fun leavesTheMasksNoPrefixCanSayToBeMatchedOneByOne() {
    assertFalse(members.coversByPrefix("74951234567"))
    assertEquals(listOf<Member>(Member.Number(Regex("^7495\\d{3}4567$"))).map { it.toString() }, members.others.map { it.toString() })
  }

  @Test
  fun findsAPoolAmongThousandsByTheCallersDigits() {
    val many = MemberSet((0 until 10_000).map { Member.Prefix("7900%05d".format(it), exact = false) })

    assertTrue(many.coversByPrefix("79000999912"))
    assertFalse(many.coversByPrefix("79010000012"))
  }

  @Test
  fun hasNoPrefixForAHiddenNumber() {
    assertFalse(members.coversByPrefix(null))
  }
}
