/**
 * Each moment has its own voice, one trigger decides when any of them sounds, and one
 * volume how loud; the cues follow the host's own status and nothing else.
 *
 * @capability sound-cues
 * @features sound-cues
 * @risk A page that asked for no cue still starts the player, a pending prompt cues at load, a subagent's finish reads as the task's finish, a question sounds as an approval, or two events in one window play twice.
 */
import { spec } from '../../fixtures/behaviour.mjs'
import { sessionList, setup } from './host.mjs'

/** Answer the prompt, then let it be asked again: one change, so one cue. */
async function promptAgain(host) {
  await host.status({ a: { running: true } })
  await host.status({ a: { running: true, pendingInteraction: { kind: 'permission' } } })
  await host.waitPosts(1)
}

export default spec({ page: 'late-forms' }, ({ test }) => {
  test('a prompt and a finished top-level session each cue once, at the volume on hand', async (t) => {
    await t.prefs({ soundTrigger: 'always', soundVolume: '55' })
    const initial = { a: { running: true } }
    const host = await setup(t, { status: initial, list: sessionList(initial) })
    t.expectThat.equal(host.posts, [], 'a run already going at load is the baseline')

    await host.status({ a: { running: true, pendingInteraction: { kind: 'permission' } } })
    t.expectThat.equal(host.posts, [{ name: 'pop', volume: 0.55 }], 'the prompt plays Pop at the volume')

    await host.status({ a: { running: true, pendingInteraction: { kind: 'permission' } } })
    t.expectThat.equal(host.posts.length, 1, 'the same pending prompt does not play again')

    await host.status({ a: { running: true } })
    await host.status({ a: { running: false } })
    t.expectThat.equal(host.posts, [{ name: 'pop', volume: 0.55 }, { name: 'tink', volume: 0.55 }], 'the finished run plays Tink')
  })

  test('a subagent waiting cues, and its finish stays quiet', async (t) => {
    await t.prefs({ soundTrigger: 'always' })
    const initial = { s: { running: true } }
    const host = await setup(t, { status: initial, list: sessionList(initial, { subagents: ['s'] }) })
    await host.status({ s: { running: false } })
    t.expectThat.equal(host.posts, [], 'a subagent stopping is not the task finishing')

    await host.status({ s: { running: false, pendingInteraction: { kind: 'permission' } } })
    t.expectThat.equal(host.posts.length, 1, 'a subagent waiting for the reader still cues')
  })

  test('two events in one reading collapse into the permission cue', async (t) => {
    await t.prefs({ soundTrigger: 'always' })
    const initial = { a: { running: true } }
    const host = await setup(t, { status: initial, list: sessionList(initial) })
    await host.status({ a: { running: false, pendingInteraction: { kind: 'permission' } } }, 0)
    await host.wait(500)
    t.expectThat.equal(host.posts.map(post => post.name), ['pop'], 'one window, and the prompt outranks the stop')
  })

  test('the trigger is read at the moment of the cue', async (t) => {
    const initial = { a: { running: true } }
    const host = await setup(t, { status: initial, list: sessionList(initial) })
    await host.status({ a: { running: true, pendingInteraction: { kind: 'permission' } } })
    t.expectThat.equal(host.posts, [], 'the default trigger is off, so nothing plays and nothing is installed')

    await t.prefs({ soundTrigger: 'always', soundVolume: '20' })
    await host.status({ a: { running: true } })
    await host.status({ a: { running: true, pendingInteraction: { kind: 'permission' } } })
    t.expectThat.equal(host.posts, [{ name: 'pop', volume: 0.2 }], 'the volume reaches the route')

    await t.prefs({ soundTrigger: 'off' })
    await host.status({ a: { running: true } })
    await host.status({ a: { running: false } })
    t.expectThat.equal(host.posts.length, 1, 'off stands the feature down again')
  })

  test('a question has a voice of its own, and starts silent', async (t) => {
    await t.prefs({ soundTrigger: 'always', soundQuestion: 'none' })
    const initial = { a: { running: true } }
    const host = await setup(t, { status: initial, list: sessionList(initial) })
    await host.status({ a: { running: true, pendingInteraction: { kind: 'question' } } })
    t.expectThat.equal(host.posts, [], 'the question slot starts on none')

    await t.prefs({ soundQuestion: 'tink' })
    await host.status({ a: { running: true } })
    await host.status({ a: { running: true, pendingInteraction: { kind: 'question' } } })
    await host.waitPosts(1)
    t.expectThat.equal(host.posts, [{ name: 'tink', volume: 0.55 }], 'the question slot plays the voice it holds')
  })

  test('a voice the host carries no file for is synthesised here rather than asked for', async (t) => {
    await t.prefs({ soundTrigger: 'always', soundQuestion: 'chime' })
    const initial = { a: { running: true } }
    const host = await setup(t, { status: initial, list: sessionList(initial) })
    await host.status({ a: { running: true, pendingInteraction: { kind: 'question' } } })
    await host.wait(600)
    t.expectThat.equal(host.posts, [], 'chime has no host file, so the page synthesises it')
  })

  test('a slot left on none is silent while the others still sound', async (t) => {
    await t.prefs({ soundTrigger: 'always', soundTurnComplete: 'none' })
    const initial = { a: { running: true } }
    const host = await setup(t, { status: initial, list: sessionList(initial) })
    await host.status({ a: { running: false } })
    t.expectThat.equal(host.posts, [], 'the finished slot asks for nothing')

    await promptAgain(host)
    t.expectThat.equal(host.posts.map(post => post.name), ['pop'], 'the approval slot still answers')
  })

  test('a prompt already pending at load is the baseline', async (t) => {
    await t.prefs({ soundTrigger: 'always' })
    const initial = { a: { running: true, pendingInteraction: { kind: 'permission' } } }
    const host = await setup(t, { status: initial, list: sessionList(initial) })
    t.expectThat.equal(host.posts, [], 'the prompt was there before the page')

    await promptAgain(host)
    t.expectThat.equal(host.posts.length, 1, 'the next prompt is a change')
  })
})
