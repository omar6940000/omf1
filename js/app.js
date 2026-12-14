/* ==========================================================================
   مطعم أم فارس – Vue.js 3 application
   - All editable content, links and social placeholders live in data()
   - QR code generated in real time with QRious; QR opens this Vercel gateway (?go=1)
   - Copy-link action with Arabic toast notification
   ========================================================================== */

(function () {
  'use strict';

  const { createApp } = Vue;

  const app = createApp({
    data() {
      return {
        /* ---------- UI state ---------- */
        isLoading: true,
        gatewayMode: new URLSearchParams(window.location.search).get('go') === '1',
        gatewayBusy: false,
        gatewayMessage: 'سيتم فتح الموقع في متصفح هاتفك للحصول على أفضل تجربة.',
        gatewayHelp: 'إذا كنت داخل واتساب ولم يفتح المتصفح، افتح قائمة واتساب ثم اختر «فتح في المتصفح». ويمكنك نسخ الرابط وفتحه يدويًا.',
        copied: false,
        logoFailed: false,
        year: new Date().getFullYear(),

        toast: {
          visible: false,
          message: '',
          type: 'success' // 'success' | 'error' | 'info'
        },

        /* Timer handles */
        loaderTimer: null,
        copiedTimer: null,
        toastTimer: null,

        /* ---------- Assets ---------- */
        assets: {
          logo: 'https://omf.kesug.com/Gemini.png'
        },

        /* ---------- Editable links ---------- */
        links: {
          website: 'https://omf.kesug.com',
          drive: 'https://drive.google.com/file/d/18AjNKd2ltlC85QF4RK-4FWGKU1aIOJlP/view?usp=drive_link'
        },

        /* ---------- Social media (replace href="#" with real URLs) ---------- */
        socials: [
          { key: 'whatsapp',  label: 'واتساب',   href: '#' },
          { key: 'facebook',  label: 'فيسبوك',   href: '#' },
          { key: 'instagram', label: 'إنستغرام', href: '#' },
          { key: 'tiktok',    label: 'تيك توك',  href: '#' }
        ],

        /* ---------- Arabic content ---------- */
        content: {
          title: 'أهلاً بكم في مطعم أم فارس',
          subtitle: 'نكهة أصيلة وضيافة دافئة تجمع العائلة على مائدة واحدة. امسحوا الرمز أو تصفحوا روابطنا لمعرفة المزيد.',
          qrCaption: 'امسح الكود للوصول المباشر للموقع',
          copyLabel: 'نسخ الرابط',
          copiedLabel: 'تم النسخ',
          primaryLabel: 'زيارة الموقع الرسمي',
          secondaryLabel: 'صور المنيو',
          socialTitle: 'تابعونا على مواقع التواصل',
          toastCopied: 'تم نسخ الرابط بنجاح',
          toastCopyFailed: 'تعذّر نسخ الرابط، حاولوا مرة أخرى',
          toastComingSoon: 'سيتم إضافة الرابط قريباً'
        },

        /* ---------- QR settings (brand colors) ---------- */
        qr: {
          size: 220,              // CSS pixel size (scaled by devicePixelRatio)
          level: 'H',             // Error correction: High (tolerates logo/print wear)
          foreground: '#3B1406',  // Deep brand brown
          background: '#FFFFFF',
          padding: 0              // Quiet zone is provided by the CSS frame
        }
      };
    },

    computed: {
      yearLabel() {
        return new Intl.NumberFormat('ar-EG').format(this.year);
      },
      chromeIntentUrl() {
        const target = this.links.website;
        const ua = navigator.userAgent || '';
        // iOS does not support Android Intent URLs; keep a normal web fallback there.
        if (!/Android/i.test(ua)) return target;
        const fallback = encodeURIComponent(target);
        const parsed = new URL(target);
        return `intent://${parsed.host}${parsed.pathname}${parsed.search}${parsed.hash}#Intent;scheme=${parsed.protocol.replace(':', '')};package=com.android.chrome;S.browser_fallback_url=${fallback};end`;
      },
      gatewayUrl() {
        const url = new URL(window.location.href);
        url.search = '';
        url.hash = '';
        url.searchParams.set('go', '1');
        return url.toString();
      }
    },

    watch: {
      'links.website'() {
        this.renderQR();
      }
    },

    mounted() {
      if (this.gatewayMode) {
        this.startGateway();
      } else {
        this.renderQR();
      }

      // Short, fast loading screen before revealing the content
      this.loaderTimer = setTimeout(() => {
        this.isLoading = false;
      }, 600);
    },

    beforeUnmount() {
      clearTimeout(this.loaderTimer);
      clearTimeout(this.gatewayTimer);
      clearTimeout(this.copiedTimer);
      clearTimeout(this.toastTimer);
    },

    methods: {
      /* ---------- QR code generation ---------- */
      renderQR() {
        const canvas = this.$refs.qrCanvas;

        if (!canvas) return;
        if (typeof QRious === 'undefined') {
          console.warn('QRious library failed to load.');
          return;
        }

        // Render the backing store at device pixel ratio for a sharp result
        const dpr = Math.max(window.devicePixelRatio || 1, 1);
        const pixelSize = Math.round(this.qr.size * dpr);

        new QRious({
          element: canvas,
          // The printed QR opens this Vercel page in gateway mode, not InfinityFree directly.
          value: this.gatewayUrl,
          size: pixelSize,
          level: this.qr.level,
          foreground: this.qr.foreground,
          background: this.qr.background,
          padding: this.qr.padding
        });
      },

      /* ---------- QR gateway ---------- */
      startGateway() {
        const ua = navigator.userAgent || '';
        const isAndroid = /Android/i.test(ua);
        const isIOS = /iPhone|iPad|iPod/i.test(ua);
        const isWhatsApp = /WhatsApp/i.test(ua);
        const isChrome = /Chrome\//i.test(ua) && !/Edg\//i.test(ua);

        this.gatewayBusy = true;

        // If already in a normal browser, go straight to the restaurant website.
        if (!isWhatsApp && (isChrome || (!isAndroid && !isIOS))) {
          window.location.replace(this.links.website);
          return;
        }

        if (isAndroid) {
          this.gatewayMessage = isWhatsApp
            ? 'نحاول فتح المنيو في Google Chrome بدل متصفح واتساب.'
            : 'نحاول فتح المنيو في Google Chrome.';

          // An automatic intent may be blocked by some in-app browsers.
          // The visible button remains available as a user-gesture fallback.
          this.gatewayTimer = setTimeout(() => {
            window.location.href = this.chromeIntentUrl;
            this.gatewayBusy = false;
            this.gatewayMessage = 'إذا لم يفتح Chrome تلقائيًا، اضغط على الزر بالأسفل.';
          }, 350);
          return;
        }

        this.gatewayBusy = false;
        if (isIOS) {
          this.gatewayMessage = 'لا تسمح iPhone لصفحات الويب بفرض فتح Safari أو Chrome تلقائيًا. استخدم زر فتح الموقع أو انسخ الرابط وافتحه في Safari.';
          this.gatewayHelp = 'من قائمة المشاركة أو قائمة المتصفح داخل التطبيق، اختر «فتح في Safari» أو «فتح في المتصفح».';
        } else {
          this.gatewayMessage = 'اضغط على الزر لفتح الموقع في المتصفح الخارجي. إذا لم يعمل، انسخ الرابط وافتحه يدويًا.';
        }
      },

      onGatewayOpen() {
        this.gatewayBusy = true;
        this.gatewayMessage = 'إذا لم ينتقل جهازك إلى Chrome، استخدم خيار نسخ الرابط.';
      },

      /* ---------- Copy link ---------- */
      async copyLink() {
        const text = this.links.website;
        let success = false;

        try {
          if (navigator.clipboard && window.isSecureContext) {
            await navigator.clipboard.writeText(text);
            success = true;
          }
        } catch (error) {
          success = false;
        }

        // Fallback for older browsers / non-secure contexts
        if (!success) {
          success = this.fallbackCopy(text);
        }

        if (success) {
          this.copied = true;
          clearTimeout(this.copiedTimer);
          this.copiedTimer = setTimeout(() => {
            this.copied = false;
          }, 2200);
          this.showToast(this.content.toastCopied, 'success');
        } else {
          this.showToast(this.content.toastCopyFailed, 'error');
        }
      },

      fallbackCopy(text) {
        const textarea = document.createElement('textarea');
        textarea.value = text;
        textarea.setAttribute('readonly', '');
        textarea.style.position = 'fixed';
        textarea.style.top = '0';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        textarea.select();
        textarea.setSelectionRange(0, text.length);

        let ok = false;
        try {
          ok = document.execCommand('copy');
        } catch (error) {
          ok = false;
        }

        document.body.removeChild(textarea);
        return ok;
      },

      /* ---------- Toast ---------- */
      showToast(message, type = 'success') {
        clearTimeout(this.toastTimer);
        this.toast = { visible: true, message, type };
        this.toastTimer = setTimeout(() => {
          this.toast.visible = false;
        }, 2600);
      },

      /* ---------- Social links ---------- */
      onSocialClick(item, event) {
        // Placeholder links: prevent jumping to top and inform the user
        if (!item.href || item.href === '#') {
          event.preventDefault();
          this.showToast(this.content.toastComingSoon, 'info');
        }
      }
    }
  });

  app.mount('#app');
})();
