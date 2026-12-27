/* SimLiv Familie — Supabase Realtime (Presence + Broadcast). No SQL tables. */
(function (global) {
  const CHANNEL = "simliv-familie-live-v1";
  const FALLBACK_URL = "https://mzjfssssnkjzvafdkrrv.supabase.co";
  const FALLBACK_ANON = "sb_publishable_k5SsCMh3Dn3_iLfZVav-Bw__Lh0eE_4";

  function supabaseConfig() {
    const cfg = global.SUPABASE_CONFIG || {};
    return {
      url: cfg.url || FALLBACK_URL,
      anonKey: cfg.anonKey || FALLBACK_ANON
    };
  }

  const listeners = {
    status: [],
    presence: [],
    event: []
  };

  let client = null;
  let channel = null;
  let selfId = null;
  let lastTrack = 0;
  let connected = false;

  function emit(kind, payload) {
    (listeners[kind] || []).forEach((fn) => {
      try { fn(payload); } catch (err) { console.warn("FamilieNet listener", err); }
    });
  }

  function on(kind, fn) {
    if (!listeners[kind]) listeners[kind] = [];
    listeners[kind].push(fn);
    return function () {
      listeners[kind] = listeners[kind].filter((x) => x !== fn);
    };
  }

  function presenceList() {
    if (!channel) return [];
    const state = channel.presenceState() || {};
    const out = [];
    Object.keys(state).forEach((key) => {
      const metas = state[key] || [];
      const meta = metas[metas.length - 1];
      if (meta) out.push(Object.assign({ presenceKey: key }, meta));
    });
    return out;
  }

  function setStatus(ok, text) {
    connected = !!ok;
    emit("status", { connected: connected, text: text || (ok ? "Live" : "Frakoblet") });
  }

  async function probe(cfg) {
    const ctrl = typeof AbortController === "function" ? new AbortController() : null;
    const timer = setTimeout(() => { if (ctrl) ctrl.abort(); }, 6000);
    try {
      await fetch(cfg.url.replace(/\/$/, "") + "/auth/v1/health", {
        method: "GET",
        mode: "no-cors",
        signal: ctrl ? ctrl.signal : undefined
      });
      return true;
    } catch (err) {
      return false;
    } finally {
      clearTimeout(timer);
    }
  }

  async function connect(player) {
    selfId = player.id;
    const cfg = supabaseConfig();
    if (!global.supabase || typeof global.supabase.createClient !== "function") {
      setStatus(false, "Frakoblet · lokalt");
      return false;
    }
    const reachable = await probe(cfg);
    if (!reachable) {
      setStatus(false, "Frakoblet · lokalt");
      return false;
    }
    try {
      client = global.supabase.createClient(cfg.url, cfg.anonKey, {
        realtime: { params: { eventsPerSecond: 12 }, timeout: 8000 }
      });
      channel = client.channel(CHANNEL, {
        config: { presence: { key: player.id }, broadcast: { ack: false, self: false } }
      });

      channel
        .on("presence", { event: "sync" }, () => emit("presence", presenceList()))
        .on("presence", { event: "join" }, () => emit("presence", presenceList()))
        .on("presence", { event: "leave" }, () => emit("presence", presenceList()))
        .on("broadcast", { event: "move" }, ({ payload }) => emit("event", { type: "move", payload }))
        .on("broadcast", { event: "chat" }, ({ payload }) => emit("event", { type: "chat", payload }))
        .on("broadcast", { event: "bubble" }, ({ payload }) => emit("event", { type: "bubble", payload }))
        .on("broadcast", { event: "decor" }, ({ payload }) => emit("event", { type: "decor", payload }))
        .on("broadcast", { event: "transfer" }, ({ payload }) => emit("event", { type: "transfer", payload }))
        .on("broadcast", { event: "sync_request" }, ({ payload }) => emit("event", { type: "sync_request", payload }))
        .on("broadcast", { event: "sync_snapshot" }, ({ payload }) => emit("event", { type: "sync_snapshot", payload }))
        .on("broadcast", { event: "social" }, ({ payload }) => emit("event", { type: "social", payload }))
        .on("broadcast", { event: "rel" }, ({ payload }) => emit("event", { type: "rel", payload }))
        .on("broadcast", { event: "invite" }, ({ payload }) => emit("event", { type: "invite", payload }))
        .on("broadcast", { event: "act" }, ({ payload }) => emit("event", { type: "act", payload }))
        .on("broadcast", { event: "romance" }, ({ payload }) => emit("event", { type: "romance", payload }))
        .on("broadcast", { event: "life" }, ({ payload }) => emit("event", { type: "life", payload }));

      const status = await Promise.race([
        new Promise((resolve) => {
          channel.subscribe(async (s) => {
            if (s === "SUBSCRIBED") {
              try {
                await channel.track(player);
                resolve("SUBSCRIBED");
              } catch (err) {
                resolve("TRACK_ERROR");
              }
            } else if (s === "CHANNEL_ERROR" || s === "TIMED_OUT" || s === "CLOSED") {
              resolve(s);
            }
          });
        }),
        new Promise((resolve) => setTimeout(() => resolve("TIMED_OUT"), 9000))
      ]);

      if (status === "SUBSCRIBED") {
        setStatus(true, "Live");
        send("sync_request", { id: player.id, t: Date.now() });
        return true;
      }
      try { await channel.unsubscribe(); } catch (e) {}
      try { await client.removeAllChannels(); } catch (e) {}
      channel = null;
      client = null;
      setStatus(false, "Frakoblet · lokalt");
      return false;
    } catch (err) {
      console.warn("FamilieNet connect", err);
      setStatus(false, "Frakoblet · lokalt");
      return false;
    }
  }

  function track(player, force) {
    if (!channel || !connected) return;
    const now = Date.now();
    if (!force && now - lastTrack < 180) return;
    lastTrack = now;
    channel.track(player).catch(() => {});
  }

  function send(event, payload) {
    if (!channel || !connected) return;
    channel.send({ type: "broadcast", event: event, payload: payload }).catch(() => {});
  }

  async function disconnect() {
    connected = false;
    if (channel) {
      try { await channel.untrack(); } catch (e) {}
      try { await channel.unsubscribe(); } catch (e) {}
    }
    if (client) {
      try { await client.removeAllChannels(); } catch (e) {}
    }
    channel = null;
    client = null;
    setStatus(false, "Frakoblet");
  }

  global.FamilieNet = {
    CHANNEL: CHANNEL,
    on: on,
    connect: connect,
    track: track,
    send: send,
    disconnect: disconnect,
    presenceList: presenceList,
    isConnected: function () { return connected; },
    selfId: function () { return selfId; }
  };
})(window);
