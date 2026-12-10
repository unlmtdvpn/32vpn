export class Logger {
  constructor(state, env) {
    this.state = state;
    this.list = [];          // in-memory, максимум 10
    this.loaded = false;
  }

  async load() {
    if (this.loaded) return;
    this.list = (await this.state.storage.get('recent')) || [];
    this.loaded = true;
  }

  async fetch(request) {
    await this.load();
    const url = new URL(request.url);

    // добавить запись
    if (url.pathname === '/add' && request.method === 'POST') {
      const entry = await request.json();
      this.list.unshift(entry);
      if (this.list.length > 10) this.list.length = 10;

      // сохраняем в storage (не KV) — переживёт выгрузку инстанса
      await this.state.storage.put('recent', this.list);

      return Response.json({ ok: true });
    }

    // получить лог
    if (url.pathname === '/get') {
      return Response.json({ count: this.list.length, requests: this.list });
    }

    return new Response('Not found', { status: 404 });
  }
}
