<!--
  - Copyright (c) 2026. Selldone® Business OS™
  -
  - Author: M.Pajuhaan
  - Web: https://selldone.com
  - ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  -
  - All rights reserved. In the weave of time, where traditions and innovations intermingle, this content was crafted.
  - From the essence of thought, through the corridors of creativity, each word, and sentiment has been molded.
  - Not just to exist, but to inspire. Like an artist's stroke or a sculptor's chisel, every nuance is deliberate.
  - Our journey is not just about reaching a destination, but about creating a masterpiece.
  - Tread carefully, for you're treading on dreams.
  -->

<template>
  <div v-if="config" class="s-shop-login-captcha" :data-provider="config.provider">
    <div ref="box" class="s-shop-login-captcha__box"></div>
    <p v-if="failed" class="s-shop-login-captcha__error" role="alert">
      {{ $t("global.need_login.captcha_unavailable") }}
    </p>
  </div>
</template>

<script lang="ts">
/**
 * Renders the shop's CAPTCHA widget (Cloudflare Turnstile, Google reCAPTCHA v2 checkbox or hCaptcha) for one
 * sign-in code request and reports its token through `v-model`. Renders nothing when the shop's public info has no
 * `captcha`, or when `captcha[action]` is off. A token works once: call `reset()` after each code request.
 */

type Provider = "turnstile" | "recaptcha" | "hcaptcha";

// All three load with explicit rendering and expose the same render/reset API on a global.
const PROVIDERS: Record<Provider, { src: string; global: string }> = {
  turnstile: { src: "https://challenges.cloudflare.com/turnstile/v0/api.js", global: "turnstile" },
  recaptcha: { src: "https://www.google.com/recaptcha/api.js", global: "grecaptcha" },
  hcaptcha: { src: "https://js.hcaptcha.com/1/api.js", global: "hcaptcha" },
};

const loading: Partial<Record<Provider, Promise<any>>> = {};

/** Loads a provider's script once per page and resolves with its global API. */
function loadProvider(provider: Provider): Promise<any> {
  const { src, global } = PROVIDERS[provider];
  if ((window as any)[global]?.render) return Promise.resolve((window as any)[global]);

  return (loading[provider] ??= new Promise((resolve, reject) => {
    const callback = `__sShopLoginCaptcha_${provider}`;
    (window as any)[callback] = () => resolve((window as any)[global]);
    const script = document.createElement("script");
    script.src = `${src}?render=explicit&onload=${callback}`;
    script.async = true;
    script.defer = true;
    script.onerror = () => {
      delete loading[provider];
      script.remove();
      reject(new Error(`${provider} could not load`));
    };
    document.head.appendChild(script);
  }));
}

export default {
  name: "SShopLoginCaptcha",
  inject: ["$shop"],
  emits: ["update:modelValue"],
  props: {
    modelValue: { type: String, default: null },
    /** Which sign-in code request this widget protects: `email` or `sms`. */
    action: { type: String, required: true },
  },
  data: () => ({
    failed: false,
    widget_id: null as any,
    api: null as any,
  }),
  computed: {
    config() {
      const captcha = this.$shop?.captcha;
      return captcha && captcha[this.action] && PROVIDERS[captcha.provider as Provider] ? captcha : null;
    },
  },
  mounted() {
    this.render();
  },
  beforeUnmount() {
    try {
      if (this.widget_id !== null) this.api?.remove?.(this.widget_id);
    } catch {
      // Already removed by the provider.
    }
  },
  methods: {
    render() {
      if (!this.config) return;
      const provider = this.config.provider as Provider;
      loadProvider(provider)
        .then((api) => {
          if (!this.$refs.box) return; // Unmounted while loading.
          this.api = api;
          this.widget_id = api.render(this.$refs.box, {
            sitekey: this.config.site_key,
            callback: (token: string) => this.$emit("update:modelValue", token),
            "expired-callback": () => this.$emit("update:modelValue", null),
            "error-callback": () => this.$emit("update:modelValue", null),
          });
        })
        .catch(() => (this.failed = true));
    },
    /** Clears the used token and shows a fresh check. */
    reset() {
      this.$emit("update:modelValue", null);
      try {
        if (this.widget_id !== null) this.api?.reset(this.widget_id);
      } catch {
        // The widget is gone; nothing to reset.
      }
    },
  },
};
</script>

<style lang="scss" scoped>
.s-shop-login-captcha {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  margin-block: 12px;

  &__box {
    min-height: 65px; // Keeps the place of the widget while it loads.
    max-width: 100%;
  }

  &__error {
    margin: 0;
    font-size: 13px;
    line-height: 1.5;
    text-align: center;
  }
}
</style>
