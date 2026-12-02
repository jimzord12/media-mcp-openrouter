export function fakeProvider(mp4, now) {
  return {
    submit: async () => ({id: String(now + 6000)}),
    status: async id => now < Number(id) ? {state: 'pending'} : {state: 'completed', cost: 0},
    download: async () => new Response(mp4, {
      headers: {'content-type': 'video/mp4', 'content-length': String(mp4.byteLength)}
    })
  };
}
