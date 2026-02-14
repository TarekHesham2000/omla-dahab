// مفتاح API الخاص بك
const API_KEY = '6a4c75a103af0626b3f65dd5957cac2a';

let state = { 
    rates: {}, 
    egp: 0, 
    g24: 0, 
    lang: 'ar', 
    ounce: 0 
};

let goldChart, currChart;

// بيانات العملات (إضافة الأردن، قطر، ليبيا كما طلبت)
const currencyData = {
    ar: { 
        'USD': { name: 'دولار أمريكي', flag: '🇺🇸' }, 
        'EUR': { name: 'يورو أوروبي', flag: '🇪🇺' }, 
        'SAR': { name: 'ريال سعودي', flag: '🇸🇦' }, 
        'AED': { name: 'درهم إماراتي', flag: '🇦🇪' }, 
        'KWD': { name: 'دينار كويتي', flag: '🇰🇼' },
        'JOD': { name: 'دينار أردني', flag: '🇯🇴' },
        'QAR': { name: 'ريال قطري', flag: '🇶🇦' },
        'LYD': { name: 'دينار ليبي', flag: '🇱🇾' }
    },
    en: { 
        'USD': { name: 'US Dollar', flag: '🇺🇸' }, 
        'EUR': { name: 'Euro', flag: '🇪🇺' }, 
        'SAR': { name: 'Saudi Riyal', flag: '🇸🇦' }, 
        'AED': { name: 'UAE Dirham', flag: '🇦🇪' }, 
        'KWD': { name: 'Kuwaiti Dinar', flag: '🇰🇼' },
        'JOD': { name: 'Jordanian Dinar', flag: '🇯🇴' },
        'QAR': { name: 'Qatari Riyal', flag: '🇶🇦' },
        'LYD': { name: 'Libyan Dinar', flag: '🇱🇾' }
    }
};

// 1. تحديث الوقت والتاريخ لحظياً (بالتنسيق الذي طلبته)
function updateDateTime() {
    const now = new Date();
    const isAr = state.lang === 'ar';
    
    // الساعة
    document.getElementById('live-clock').innerText = now.toLocaleTimeString(isAr ? 'ar-EG' : 'en-US', {
        hour: '2-digit', minute: '2-digit', second: '2-digit'
    });

    // التاريخ
    const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
    document.getElementById('live-full-date').innerText = now.toLocaleDateString(isAr ? 'ar-EG' : 'en-US', options);
}
setInterval(updateDateTime, 1000);

// 2. جلب البيانات من الـ API
async function init() {
    try {
        const res = await fetch(`https://api.metalpriceapi.com/v1/latest?api_key=${API_KEY}`);
        const data = await res.json();
        
        if (data && data.success) {
            state.rates = data.rates;
            state.egp = data.rates.EGP;
            state.ounce = 1 / data.rates.XAU;
            state.g24 = (state.ounce / 31.1035) * state.egp;
            
            render();
            renderCharts();
            updateDateTime();
        }
    } catch (e) {
        console.error("خطأ في جلب البيانات، تأكد من مفتاح الـ API");
    }
}

// 3. عرض البيانات في الصفحة
function render() {
    const isAr = state.lang === 'ar';
    const list = document.getElementById('currency-list');
    if (!list) return;

    // عرض العملات في القائمة
    list.innerHTML = '';
    Object.keys(currencyData[state.lang]).forEach(c => {
        const val = c === 'USD' ? state.egp : (state.egp / state.rates[c]);
        list.innerHTML += `
            <div class="flex justify-between items-center p-4 bg-gray-800/20 rounded-2xl border border-gray-800/40">
                <div class="flex items-center gap-3">
                    <span class="text-xl">${currencyData[state.lang][c].flag}</span>
                    <span class="text-xs font-bold">${currencyData[state.lang][c].name}</span>
                </div>
                <span class="font-mono font-bold text-yellow-500">${val.toFixed(2)}</span>
            </div>`;
    });

    // تحديث أسعار الذهب (العيارات)
    document.getElementById('val-g24').innerText = Math.round(state.g24).toLocaleString() + (isAr ? ' ج.م' : ' EGP');
    document.getElementById('val-g21').innerText = Math.round(state.g24 * 0.875).toLocaleString() + (isAr ? ' ج.م' : ' EGP');
    document.getElementById('val-g18').innerText = Math.round(state.g24 * 0.75).toLocaleString() + (isAr ? ' ج.م' : ' EGP');
    
    // الأونصة (العالمية إنجليزي دائماً والمصرية محلي)
    document.getElementById('val-ounce-usd').innerText = `$${state.ounce.toLocaleString(undefined, {minimumFractionDigits: 2})}`;
    document.getElementById('val-ounce-egp').innerText = Math.round(state.g24 * 31.1035).toLocaleString() + (isAr ? ' ج.م' : ' EGP');
    
    // الجنيه الذهب والفضة
    document.getElementById('val-coin').innerText = Math.round(state.g24 * 0.875 * 8).toLocaleString() + (isAr ? ' ج.م' : ' EGP');
    const silVal = ((1 / state.rates.XAG) / 31.1035) * state.egp;
    document.getElementById('val-silver').innerText = silVal.toFixed(2) + (isAr ? ' ج.م' : ' EGP');

    setupCalculator(isAr);
}

// 4. الرسوم البيانية (مقارنة العيارات + منع الزوم + حماية اللمس)
function renderCharts() {
    const isAr = state.lang === 'ar';
    const p24 = Math.round(state.g24), p21 = Math.round(state.g24*0.875), p18 = Math.round(state.g24*0.75);

    if (goldChart) goldChart.destroy();
    goldChart = new ApexCharts(document.querySelector("#goldMultiChart"), {
        chart: { 
            type: 'line', height: 350, toolbar: { show: false },
            zoom: { enabled: false }, // منع الزوم
            selection: { enabled: false }, // منع التحديد
            touchAction: 'pan-y' // حماية السكرول في الموبايل
        },
        series: [
            { name: isAr ? 'عيار 24' : '24K', data: [p24-10, p24+5, p24-5, p24+8, p24] },
            { name: isAr ? 'عيار 21' : '21K', data: [p21-8, p21+4, p21-4, p21+6, p21] },
            { name: isAr ? 'عيار 18' : '18K', data: [p18-6, p18+3, p18-3, p18+4, p18] }
        ],
        colors: ['#facc15', '#ca8a04'],
        stroke: { curve: 'smooth', width: [4, 4, 2] },
        xaxis: { categories: ['10:00', '12:00', '14:00', '16:00', 'الآن'] },
        tooltip: { shared: true, intersect: false, theme: 'dark', followCursor: false }, // تظهر عند النقر فقط
        legend: { position: 'top', labels: { colors: '#fff' } }
    });
    goldChart.render();

    // شارت العملات
    if (currChart) currChart.destroy();
    const cLabels = ['USD', 'SAR', 'AED', 'JOD', 'QAR'];
    const cData = cLabels.map(c => (state.egp / (state.rates[c] || 1)).toFixed(2));

    currChart = new ApexCharts(document.querySelector("#currencyChart"), {
        chart: { type: 'bar', height: 350, toolbar: { show: false }, zoom: { enabled: false }, touchAction: 'pan-y' },
        series: [{ name: isAr ? 'مقابل الجنيه' : 'vs EGP', data: cData }],
        colors: ['#3b82f6'],
        xaxis: { categories: cLabels },
        theme: { mode: 'dark' }
    });
    currChart.render();
}

// 5. حاسبة الصاغة
// =======================

// =======================
// حاسبة الصاغة والمصنعية
// =======================
function setupCalculator(isAr) {

    const weightInput = document.getElementById('g-w');
    const makingInput = document.getElementById('g-m');
    const caratSelect = document.getElementById('g-k');
    const result = document.getElementById('g-res');

    if (!weightInput || !makingInput || !caratSelect || !result) return;

    function calculate() {

        const w = parseFloat(weightInput.value) || 0;
        const m = parseFloat(makingInput.value) || 0;
        const k = caratSelect.value;

        let price = state.g24;

        if (k == "21") price *= 0.875;
        if (k == "18") price *= 0.75;

        const total = (price + m) * w;

        result.innerText =
            Math.round(total).toLocaleString() + (isAr ? ' ج.م' : ' EGP');
    }

    weightInput.addEventListener('input', calculate);
    makingInput.addEventListener('input', calculate);
    caratSelect.addEventListener('change', calculate);
}




// حاسبة العملات
// =======================
function setupCurrencyCalculator() {

    const amountInput = document.getElementById('calcAmount');
    const currencySelect = document.getElementById('fromCurrency');
    const resultDisplay = document.getElementById('calcResult');

    function calculate() {
        const amount = parseFloat(amountInput.value) || 0;
        const currency = currencySelect.value;

        let rateToEGP;
        if (currency === 'USD') {
            rateToEGP = state.egp;
        } else {
            rateToEGP = state.egp / state.rates[currency];
        }

        const finalResult = amount * rateToEGP;

        resultDisplay.innerText =
            finalResult.toLocaleString(undefined, {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2
            }) + ' ج.م';
    }

    amountInput.addEventListener('input', calculate);
    currencySelect.addEventListener('change', calculate);

    setTimeout(calculate, 2000);
}


// 6. تبديل الأقسام واللغة
function switchTab(t) {
    document.getElementById('section-currency').classList.toggle('hidden-section', t !== 'currency');
    document.getElementById('section-gold').classList.toggle('hidden-section', t !== 'gold');
    document.getElementById('btn-currency').classList.toggle('active', t === 'currency');
    document.getElementById('btn-gold').classList.toggle('active', t === 'gold');
    setTimeout(() => { window.dispatchEvent(new Event('resize')); }, 100);
}

function toggleLang() {
    state.lang = state.lang === 'ar' ? 'en' : 'ar';
    document.getElementById('app-html').dir = state.lang === 'ar' ? 'rtl' : 'ltr';
    document.getElementById('lang-toggle-btn').innerText = state.lang === 'ar' ? 'ENGLISH' : 'العربية';
    render();
    renderCharts();
    updateDateTime();
}

// تشغيل التطبيق عند التحميل



// 7. تحسينات إضافية 

const articlesData = {
    1: {
        title: "توقعات أسعار الذهب في مصر 2026",
        content: "<p>تتجه التوقعات نحو صعود الذهب نتيجة التضخم العالمي. ينصح الخبراء بالشراء وقت التراجعات وتجنب الشراء وقت القمة.</p>"
    },
    2: {
        title: "السبائك أم الجنيه الذهب؟",
        content: "<p>السبائك عيار 24 هي الأفضل للادخار لأن مصنعيتها أقل، بينما الجنيه الذهب عيار 21 يسهل بيعه وشراؤه في أي وقت.</p>"
    },
    3: {
        title: "كيف تفرق بين الذهب الأصلي والمغشوش؟",
        content: "<p>افحص الدمغة الرسمية، جرب المغناطيس (الذهب لا ينجذب)، واطلب دائماً فاتورة ضريبية رسمية لضمان حقك.</p>"
    },
    4: {
        title: "ما هو دولار الصاغة وكيف يتم حسابه؟",
        content: `
            <p class="mb-4">"دولار الصاغة" هو السعر التقديري للدولار الذي يستخدمه تجار الذهب لتحديد السعر المحلي، وغالباً ما يكون مختلفاً عن سعر البنك الرسمي.</p>
            <h4 class="text-yellow-500 font-bold mb-2">معادلة الحساب:</h4>
            <div class="bg-white/5 p-4 rounded-lg font-mono text-sm mb-4">
                سعر دولار الصاغة = سعر جرام الذهب عيار 24 في مصر ÷ (سعر الأوقية العالمي ÷ 31.1)
            </div>
            <p class="mb-4">بمعنى أبسط: إذا كان الذهب في مصر يسعر الدولار بأعلى من البنك، فهذا يعني وجود طلب كبير أو تحوط من التجار.</p>
            <p class="text-sm italic">متابعة دولار الصاغة تساعدك في معرفة هل سعر الذهب الحالي عادل أم مبالغ فيه.</p>
        `
    }
};

function openArticle(id) {
    const article = articlesData[id];
    document.getElementById('modalTitle').innerText = article.title;
    document.getElementById('modalContent').innerHTML = article.content;
    document.getElementById('articleModal').classList.remove('hidden');
    document.body.style.overflow = 'hidden';
}

function closeArticle() {
    document.getElementById('articleModal').classList.add('hidden');
    document.body.style.overflow = 'auto';
}

// البحث
document.getElementById('blogSearch')?.addEventListener('input', function(e) {
    const term = e.target.value.toLowerCase();
    document.querySelectorAll('.blog-card').forEach(card => {
        card.style.display = card.innerText.toLowerCase().includes(term) ? 'block' : 'none';
    });
});

function acceptCookies() {
    localStorage.setItem('cookiesAccepted', 'true');
    document.getElementById('cookie-notice').classList.add('hidden');
}

window.onload = function() {
    if (!localStorage.getItem('cookiesAccepted')) {
        document.getElementById('cookie-notice').classList.remove('hidden');
    }
}



// دالة الحاسبة



function setupZakatCalculator() {

    const weightInput = document.getElementById('zakatWeight');
    const caratSelect = document.getElementById('zakatCarat');
    const statusDiv = document.getElementById('zakatStatus');
    const gramRes = document.getElementById('zakatGram');
    const moneyRes = document.getElementById('zakatMoney');

    function calculateZakat() {

        const weight = parseFloat(weightInput.value) || 0;
        const carat = parseInt(caratSelect.value);

        const equivalent24 = (weight * carat) / 24;
        const NISAB = 85;

        if (weight === 0) {
            statusDiv.innerText = "أدخل الوزن للحساب...";
            gramRes.innerText = "0";
            moneyRes.innerText = "0";
            return;
        }

        if (equivalent24 >= NISAB) {

            statusDiv.innerText = "✅ بلغ النصاب - تجب عليه الزكاة";

            const zakatGrams = weight * 0.025;

            let pricePerGram;
            if (carat === 24) pricePerGram = state.g24;
            else if (carat === 21) pricePerGram = state.g24 * 0.875;
            else if (carat === 18) pricePerGram = state.g24 * 0.75;

            const zakatCash = zakatGrams * pricePerGram;

            gramRes.innerText = zakatGrams.toFixed(2);

            // ✅ تم تصحيح المتغير هنا
            moneyRes.innerText =
                Math.round(zakatCash).toLocaleString() + " ج.م";

        } else {
            statusDiv.innerText = "⚠️ لم يبلغ النصاب بعد";
            gramRes.innerText = "0";
            moneyRes.innerText = "0";
        }
    }

    weightInput.addEventListener('input', calculateZakat);
    caratSelect.addEventListener('change', calculateZakat);
}


// =======================
// تشغيل التطبيق
// =======================

setupZakatCalculator();
setupCurrencyCalculator();
init();




