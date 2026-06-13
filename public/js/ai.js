// ERS AI Assistant and Classification Engine
const ERSAI = {
  firstAidGuidelines: {
    cpr: {
      en: "<strong>Cardiopulmonary Resuscitation (CPR) Guide:</strong><br>1. Push hard and fast in the center of the chest (100-120 compressions per minute).<br>2. Compress to a depth of at least 2 inches (5 cm).<br>3. Allow chest to rise completely between compressions.<br>4. If trained, deliver 2 rescue breaths after every 30 compressions.",
      so: "<strong>Hannaanka Gurmadka CPR (Naf-badbaadin):</strong><br>1. Si xoog ah ugu cadaadi bartamaha xabadka qofka xawaare dhan 100-120 riixis daqiiqadiiba.<br>2. Riix xabadka hoos u dhac dhan 5 cm (2 inches).<br>3. U ogolaan xabadka inuu dib u soo kaco cadaadis kasta dabadii.<br>4. Haddii laguu tababaray, sii 2 neefsasho gurmad ah 30-kii riixisba."
    },
    bleed: {
      en: "<strong>Bleeding Control Guide:</strong><br>1. Apply direct pressure to the wound with a clean sterile cloth.<br>2. Maintain continuous pressure until bleeding stops.<br>3. If bleeding is severe on limbs, apply a tourniquet above the wound.<br>4. Keep the patient warm and elevate the injured limb if possible.",
      so: "<strong>Xakamaynta Dhiigbaxa:</strong><br>1. Cadaadis toos ah saar dhaawaca adigoo adeegsanaya maro nadiif ah.<br>2. Hay cadaadiska adiga oo aan ka qaadin marada ilaa dhiiggu istaago.<br>3. Haddii uu dhiigbaxu daran yahay oo addimada yahay, ku xir xarig (tourniquet) dhaawaca dushiisa.<br>4. Qofka diiri oo addinka dhaawacmay kor u qaad."
    },
    dhiig: {
      en: "<strong>Bleeding Control Guide:</strong><br>1. Apply direct pressure to the wound with a clean sterile cloth.<br>2. Maintain continuous pressure until bleeding stops.<br>3. If bleeding is severe on limbs, apply a tourniquet above the wound.<br>4. Keep the patient warm and elevate the injured limb if possible.",
      so: "<strong>Xakamaynta Dhiigbaxa:</strong><br>1. Cadaadis toos ah saar dhaawaca adigoo adeegsanaya maro nadiif ah.<br>2. Hay cadaadiska adiga oo aan ka qaadin marada ilaa dhiiggu istaago.<br>3. Haddii uu dhiigbaxu daran yahay oo addimada yahay, ku xir xarig (tourniquet) dhaawaca dushiisa.<br>4. Qofka diiri oo addinka dhaawacmay kor u qaad."
    },
    fire: {
      en: "<strong>Fire Emergency Safety:</strong><br>1. Evacuate the building immediately. Do not use elevators.<br>2. If smoke is present, crawl low under the smoke to escape.<br>3. Touch doors with the back of your hand before opening. If hot, use an alternate route.<br>4. Call the fire department immediately once safe.",
      so: "<strong>Bedbaadada Xilliga Dabka:</strong><br>1. Isla markiiba ka bax dhismaha. Ha isticmaalin wiishka.<br>2. Haddii uu qiiq jiro, ku gurguur hoos si aad uga badbaaddo qiiqa neefta caburiya.<br>3. Gacanta dhabarkeeda ku taabo albaabka ka hor inta aanad furin. Haddii uu kulul yahay, marin kale dooro.<br>4. Wac dab-damiska isla marka aad badbaaddo hesho."
    },
    dab: {
      en: "<strong>Fire Emergency Safety:</strong><br>1. Evacuate the building immediately. Do not use elevators.<br>2. If smoke is present, crawl low under the smoke to escape.<br>3. Touch doors with the back of your hand before opening. If hot, use an alternate route.<br>4. Call the fire department immediately once safe.",
      so: "<strong>Bedbaadada Xilliga Dabka:</strong><br>1. Isla markiiba ka bax dhismaha. Ha isticmaalin wiishka.<br>2. Haddii uu qiiq jiro, ku gurguur hoos si aad uga badbaaddo qiiqa neefta caburiya.<br>3. Gacanta dhabarkeeda ku taabo albaabka ka hor inta aanad furin. Haddii uu kulul yahay, marin kale dooro.<br>4. Wac dab-damiska isla marka aad badbaaddo hesho."
    },
    accident: {
      en: "<strong>Road Accident First Aid:</strong><br>1. Do not move injured victims unless there is immediate danger (e.g. fire/explosion risk).<br>2. Check for responsiveness and breathing. Start CPR if not breathing.<br>3. Apply pressure to stop visible bleeding.<br>4. Keep the neck stabilized if a spinal injury is suspected.",
      so: "<strong>Gurmadka Shilalka Gaadiidka:</strong><br>1. Ha dhaqaajin qofka dhaawacmay ilaa khatar kale oo degdeg ah (sida qarax/dab) jirto mooyee.<br>2. Hubi miyirka iyo neefsashada. Ku bilow CPR haddii aanu neefsanayn.<br>3. Cadaadi dhaawacyada si dhiigbaxa u joojiso.<br>4. Hubi in qoortu aanay dhaqaaqin haddii aad ka shakido dhaawac laf-dhabarta ah."
    },
    shil: {
      en: "<strong>Road Accident First Aid:</strong><br>1. Do not move injured victims unless there is immediate danger (e.g. fire/explosion risk).<br>2. Check for responsiveness and breathing. Start CPR if not breathing.<br>3. Apply pressure to stop visible bleeding.<br>4. Keep the neck stabilized if a spinal injury is suspected.",
      so: "<strong>Gurmadka Shilalka Gaadiidka:</strong><br>1. Ha dhaqaajin qofka dhaawacmay ilaa khatar kale oo degdeg ah (sida qarax/dab) jirto mooyee.<br>2. Hubi miyirka iyo neefsashada. Ku bilow CPR haddii aanu neefsanayn.<br>3. Cadaadi dhaawacyada si dhiigbaxa u joojiso.<br>4. Hubi in qoortu aanay dhaqaaqin haddii aad ka shakido dhaawac laf-dhabarta ah."
    }
  },

  init() {
    this.setupEventListeners();
  },

  setupEventListeners() {
    // Send chat button
    const sendBtn = document.getElementById('send-chat-btn');
    if (sendBtn) {
      sendBtn.addEventListener('click', () => this.handleChatInput());
    }

    // Enter key press in chat input
    const chatInput = document.getElementById('chat-input');
    if (chatInput) {
      chatInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') this.handleChatInput();
      });
    }

    // AI Sandbox Classifier trigger
    const classifyBtn = document.getElementById('ai-sandbox-classify-btn');
    if (classifyBtn) {
      classifyBtn.addEventListener('click', () => this.runSandboxClassification());
    }
  },

  handleChatInput() {
    const input = document.getElementById('chat-input');
    const query = input.value.trim();
    if (!query) return;

    // Display user message
    this.addChatMessage(query, 'user');
    input.value = '';

    // Simulate Bot response with typing delay
    setTimeout(() => {
      const response = this.generateBotResponse(query);
      this.addChatMessage(response, 'bot');
    }, 800);
  },

  addChatMessage(text, sender) {
    const container = document.getElementById('chat-messages');
    const msg = document.createElement('div');
    msg.className = `chat-msg ${sender}`;
    msg.innerHTML = `<div class="msg-content">${text}</div>`;
    container.appendChild(msg);
    
    // Auto scroll to bottom
    container.scrollTop = container.scrollHeight;
  },

  generateBotResponse(query) {
    const lower = query.toLowerCase();
    
    // Identify Somali language indicators
    const isSomali = lower.includes('ku') || lower.includes('ah') || lower.includes('iyo') || lower.includes('uu') || lower.includes('soo') || lower.includes('ee');
    const lang = isSomali ? 'so' : 'en';

    // Match keywords
    let matchedKey = null;
    Object.keys(this.firstAidGuidelines).forEach(key => {
      if (lower.includes(key)) {
        matchedKey = key;
      }
    });

    if (matchedKey) {
      return this.firstAidGuidelines[matchedKey][lang];
    }

    // Fallbacks
    if (lang === 'so') {
      return "Waan ku maqlay. Maamulka degdegga ah waa la ogeysiiyay, kooxduna way soo socotaa. Fadlan is-deji, neefso, oo halkaaga joog. Ma kaaga caawin karaa casharrada caafimaad ee CPR, joojinta dhiigga ama badbaadada dabka?";
    } else {
      return "Understood. The emergency command center has been notified and dispatch is underway. Please stay calm, remain where you are, and stay safe. Can I assist you with guidelines for CPR, bleeding control, or fire safety?";
    }
  },

  async runSandboxClassification() {
    const text = document.getElementById('ai-sandbox-text').value;
    if (!text) {
      App.showToast("Validation Error", "Please provide incident description to classify.", "warning");
      return;
    }

    App.showToast("AI Processing", "Analyzing syntax in sandbox...", "info");

    try {
      const response = await API.classifyAI('text', text);
      if (response && response.success) {
        const resultCard = document.getElementById('ai-classification-result');
        const label = document.getElementById('ai-result-label');
        const conf = document.getElementById('ai-result-conf');
        const desc = document.getElementById('ai-result-desc');

        label.textContent = response.result.label;
        conf.textContent = `${(response.result.confidence * 100).toFixed(0)}% Confidence`;
        desc.textContent = response.result.description;

        // Color alignment
        label.className = 'badge';
        if (response.result.category === 'Fire Emergency') label.classList.add('badge-critical');
        else if (response.result.category === 'Road Accident') label.classList.add('badge-critical');
        else if (response.result.category === 'Security Emergency') label.classList.add('badge-warning');
        else label.classList.add('badge-info');

        resultCard.classList.remove('hidden');
        App.showToast("AI Classification Done", `Analyzed category: ${response.result.label}`, "success");
      }
    } catch (err) {
      App.showToast("AI Error", "Failed to run classification simulation.", "danger");
    }
  }
};
