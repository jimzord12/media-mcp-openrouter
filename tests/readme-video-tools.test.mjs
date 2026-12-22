import { test } from 'node:test';
import assert from 'node:assert/strict';
import { read, sectionText } from './support/docs.mjs';

// What README.md tells a user about the shared service's video tools. Each phrase is short, so that the sentence
// around it can be reworded.

const VIDEO_TOOLS = sectionText(read('README.md'), '### Start a video from the chat');

const assertSays = (phrases) => {
  const missing = phrases.filter((phrase) => !VIDEO_TOOLS.includes(phrase));
  assert.deepEqual(missing, [], "phrases missing from the README's video section");
};

test("the README's video section names both tools, and list_video_models starts nothing and shows no prices", () => {
  assertSays(['`generate_video`', '`list_video_models`', 'starts nothing and shows no prices']);
});

test("the README's video section says what a repeated request ID does, with the same inputs and with others", () => {
  assertSays(['same request ID with the same inputs returns the same job', 'never starts another', 'with other inputs is refused']);
});

test("the README's video section says images are upload references, used in their upload's role, for one job", () => {
  assertSays(['up to 18 images', 'upload reference', 'first frame, last frame or reference', 'one job only']);
});

test("the README's video section says the options reply starts nothing and is confirmed under a new request ID", () => {
  assertSays(['Without a duration or a resolution', "lists the model's options and starts nothing", 'under a new request ID']);
});

test("the README's video section gives the limits on active jobs, with their settings", () => {
  assertSays(['one active job', 'five in all', '`GENERATION_LIMIT_PER_USER`', '`GENERATION_LIMIT_TOTAL`', 'at capacity']);
});

test("the README's video section says fake mode makes no video and spends no credits, and the live service stays in it", () => {
  assertSays(['completes 5 seconds after acceptance', 'makes no video and spends no credits', 'live service stays in fake mode']);
});

test("the README's video section says a real job's video cannot be retrieved yet", () => {
  assertSays(["real job's video cannot be retrieved yet"]);
});
