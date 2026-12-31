import handler from "vinext/server/fetch-handler"

export default {
  async fetch(request: Request, env: unknown, ctx: ExecutionContext) {
    const result = await handler.fetch(request, env, ctx)
    const response = new Response(result.body, result)
    response.headers.set("X-Robots-Tag", "noindex, nofollow")
    return response
  },
}
