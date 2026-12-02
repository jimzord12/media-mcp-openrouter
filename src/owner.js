export function ownerIdentity(request, env) {
  // Only ChatGPT Sites ingress may dispatch to this Worker.
  const identity = request.headers.get('oai-authenticated-user-id');
  return identity && (!env.MEDIA_OWNER_ID || env.MEDIA_OWNER_ID === identity) ? identity : null;
}
