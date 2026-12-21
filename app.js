"use strict";
const $ = (id) => document.getElementById(id);
const worlds = {
  planner:{title:"Deney Masası",goal:"Elindeki malzemelerle aynı soruyu hangi düzenekle araştırabileceğini bul.",type:"Uygulamalı fen",hello:"Bir malzemen eksikse aynı öğrenme hedefini koruyan başka bir düzenek bulmana yardımcı olabilirim."},
  pendulum:{title:"Fen Laboratuvarı",goal:"Bir hipotez kur, sarkaç sürelerini ölç ve ölçümden sonuç çıkar.",type:"Deney tasarımı",hello:"İp uzunluğu ve kütleyi ayrı ayrı değiştir. İstersen deneyini beraber yorumlayalım."},
  color:{title:"Renkli Defter",goal:"Paletten bir renk seç. Bir karakter seç ve ayrı parçalarını renklendir.",type:"Görsel sanatlar",hello:"Karakterin için renk fikirleri bulabiliriz."},
  lab:{title:"Deney Verisi Atölyesi",goal:"Üç ölçümü karşılaştır. Sonuç çıkarmadan önce deney koşullarını incele.",type:"Ortaokul · Fen ve matematik",hello:"Bir deneyin verilerini yorumlamak için bana soru sorabilirsin."},
  bridge:{title:"Kâğıt Köprü Testi", goal:"İki köprüyü aynı koşulda dene. En çok yük taşıyanı seç.", type:"Fen · Simülasyon", hello:"Merhaba! Ben Pofik 🌼 Tohumları karşıya geçirmek için önce bir köprü kur. Yük koydukça ne olduğunu birlikte izleyelim."},
  words:{title:"Sözcük ve Anlam", goal:"Doğru sözcükleri bul ve bahçenin tabelasını tamamla.", type:"İlkokul · Türkçe", hello:"Bir tabela hazırlayalım! İlkinde kelime değişsin ama cümlenin anlamı aynı kalsın."},
  pattern:{title:"Örüntü Kurma", goal:"Diziyi takip et ve sıradaki bitkiyi dik.", type:"Okul öncesi · Örüntü", hello:"Örüntüleri beraber keşfedebiliriz."},
  math:{title:"Kesir Modelleme", goal:"Aynı büyüklükteki iki tarlada yarımın farklı gösterimlerini bul.", type:"İlkokul · Matematik", hello:"Kesirlerle ilgili aklına takılanları bana sorabilirsin."},
  nature:{title:"Çimlenme Gözlemi", goal:"Bir fasulyenin büyüme aşamalarını sıraya koy.", type:"İlkokul · Doğa", hello:"Bir tohumun nasıl büyüdüğünü konuşabiliriz."}
};
let current = "pendulum";
let starred = new Set();
try {
  const saved = JSON.parse(localStorage.getItem("okul-bahcesi-v3"));
  if (Array.isArray(saved)) starred = new Set(saved.filter((key) => Object.hasOwn(worlds,key)));
} catch {}
function star(world) {
  starred.add(world);
  try { localStorage.setItem("okul-bahcesi-v3", JSON.stringify([...starred])); } catch {}
  recordDaily(world);
}
const histories = Object.fromEntries(Object.keys(worlds).map((key) => [key,[]]));
function drawMessage(text, who) {
  const bubble = document.createElement("div");
  bubble.className = "bubble " + who;
  bubble.textContent = text;
  if(who==="guide"){
    const play=document.createElement("button");play.type="button";play.className="earPlay replyAudio";
    play.setAttribute("aria-pressed","false");play.setAttribute("aria-label","Pofik’in yanıtını dinle veya durdur");
    play.innerHTML="<span>🔊 Dinle</span><span>■ Durdur</span>";
    play.onclick=()=>narrate(text,play);bubble.append(play);
  }
  $("messages").append(bubble);return bubble;
}
function say(text, who = "guide") {
  histories[chatChannel()].push({text,who});
  const sentBubble=drawMessage(text,who);
  if(who==="me")hush();
  else if($("chatAuto").checked&&!$("chatBody").hidden&&!chatBox.hidden)narrate(text,sentBubble.querySelector(".replyAudio"));
  $("messages").scrollTop = $("messages").scrollHeight;
}
function switchWorld(key) {
  if (typeof switchShelf === "function") switchShelf("games");
  current = key;
  $("showPlanner").setAttribute("aria-pressed",String(key==="planner"));
  $("showGames").setAttribute("aria-pressed",String(key!=="planner"));
  if (key === "planner") renderPlanner();
  showArea(areaForWorld[key]);
  for (const world of Object.keys(worlds)) $(world + "Game").hidden = world !== key;
  document.querySelectorAll("[data-world]").forEach((button) => {
    const selected = button.dataset.world === key;
    button.setAttribute("aria-pressed", String(selected));
    if (selected) button.setAttribute("aria-current","page");
    else button.removeAttribute("aria-current");
  });
  $("title").textContent = worlds[key].title;
  $("objective").textContent = worlds[key].goal;
  $("category").textContent = worlds[key].type;
  $("boardNote").hidden = key !== "bridge";
  if (key === "color") renderPainting();
  if (key === "lab") renderLab();
  $("messages").replaceChildren();
  $("chatOpening").textContent = worlds[key].hello;
  for (const message of histories[key]) drawMessage(message.text,message.who);
  $("messages").scrollTop = $("messages").scrollHeight;
}
document.querySelectorAll("[data-world]").forEach((button) => button.addEventListener("click", () => switchWorld(button.dataset.world)));

const limits = {short:{flat:3,folded:8},wide:{flat:2,folded:5}};
const paperName = {flat:"Düz",folded:"Akordeon"};
const gapName = {short:"kısa",wide:"geniş"};
function newBridge() { return {design:null,gap:"short",load:0,collapsed:false,delivered:false,trials:{short:{},wide:{}}}; }
let bridge = newBridge();
function winnerAt(gap) {
  const trials = bridge.trials[gap];
  if (Object.keys(trials).length !== 2) return null;
  return trials.flat > trials.folded ? "flat" : "folded";
}
function renderBridge() {
  const {design,gap,load,collapsed,delivered,trials} = bridge;
  $("stands").dataset.gap = gap;
  $("deck").dataset.gap = gap;
  $("deck").dataset.kind = design || "";
  $("deck").classList.toggle("placed", Boolean(design));
  $("deck").classList.toggle("crashed", collapsed);
  $("loads").classList.toggle("crashed", collapsed);
  $("loads").replaceChildren(...Array.from({length:load}, () => {
    const token = document.createElement("span");
    token.className = "load";
    token.textContent = "📦";
    return token;
  }));
  $("sparkles").hidden = !delivered;
  $("cart").hidden = !delivered;
  $("gapToggle").textContent = "Destek aralığı " + gapName[gap];
  $("gapToggle").setAttribute("aria-pressed", String(gap === "wide"));
  $("addLoad").disabled = !design || collapsed || delivered;
  $("gapToggle").disabled = delivered;
  $("deliver").hidden = !winnerAt(gap) || !design || collapsed || load < 3 || delivered;
  $("sceneText").textContent = delivered ? "Tohumlar bahçeye ulaştı! ✨" : collapsed ? "Köprü çöktü. Ölçüm kaydedildi." : design ? paperName[design] + " köprü · " + load + " paket" : "Bir kâğıt köprü seç.";
  $("results").replaceChildren(...Object.entries(trials).flatMap(([width,tests]) => Object.entries(tests).map(([kind,value]) => {
    const item = document.createElement("span");
    item.className = "result";
    item.textContent = paperName[kind] + " · " + gapName[width] + " aralık · " + value + " paket";
    return item;
  })));
  document.querySelectorAll("[data-paper]").forEach((button) => {
    const selected = button.dataset.paper === design;
    button.classList.toggle("chosen", selected);
    button.setAttribute("aria-pressed", String(selected));
    button.disabled = delivered;
  });
}
function announceBridge(text) { $("bridgeNote").textContent = text; }
function bridgeHint() {
  if (bridge.delivered) return "Tohumlar ulaştı! İstersen Sözcük ve Anlam’ne geçip bahçenin tabelasını yap.";
  if (!bridge.design) return "Düz kâğıt veya akordeon köprüyü seç. Sonra paketleri teker teker koy.";
  if (winnerAt(bridge.gap)) return "İki ölçüm de hazır. Daha çok paket taşıyan tasarımı yeniden kur, üç paket yükle ve bahçeye taşı.";
  if (bridge.collapsed) {
    const other = bridge.design === "flat" ? "Akordeon" : "Düz";
    return other + " köprüyü aynı destek aralığında kur. Böylece yalnızca kâğıdın şekli değişir.";
  }
  return "Paketleri, köprü dayanamayana kadar tek tek ekle. Oyun en son taşıdığı paket sayısını kaydedecek.";
}
document.querySelectorAll("[data-paper]").forEach((button) => button.addEventListener("click", () => {
  bridge.design = button.dataset.paper;
  bridge.load = 0;
  bridge.collapsed = false;
  $("bridgeNote").textContent = "";
  renderBridge();
}));
$("gapToggle").addEventListener("click", () => {
  const previous = bridge.gap;
  bridge.gap = previous === "short" ? "wide" : "short";
  bridge.load = 0;
  bridge.collapsed = false;
  renderBridge();
  if (Object.keys(bridge.trials[previous]).length === 1 && !Object.keys(bridge.trials[bridge.gap]).length) announceBridge("Destek aralığını değiştirdin. İlk ölçüm " + gapName[previous] + " aralıktaydı. İki tasarımı karşılaştırmak için aralığı geri al ya da ikisini de yeni aralıkta ölç.");
});
$("addLoad").addEventListener("click", () => {
  if (!bridge.design || bridge.collapsed || bridge.delivered) return;
  bridge.load += 1;
  const capacity = limits[bridge.gap][bridge.design];
  if (bridge.load > capacity) {
    bridge.collapsed = true;
    bridge.trials[bridge.gap][bridge.design] = capacity;
    announceBridge(paperName[bridge.design] + " köprü " + capacity + " paket taşıdı. " + bridgeHint());
  }
  renderBridge();
});
$("deliver").addEventListener("click", () => {
  if (!winnerAt(bridge.gap) || bridge.load < 3 || bridge.collapsed || bridge.delivered) return;
  if (bridge.design !== winnerAt(bridge.gap)) {
    announceBridge("Bu köprü üç paketi taşıdı. Görevde iki ölçümden daha çok yük taşıyan tasarımı seçiyoruz. Sonuç kartlarını karşılaştır.");
    return;
  }
  bridge.delivered = true;
  star("bridge");
  renderBridge();
  announceBridge("Tohumlar ulaştı! İki köprüyü aynı aralıkta denedin ve seçimini ölçüme dayandırdın. Bir bahçe yıldızı kazandın. ✨");
});
$("resetBridge").addEventListener("click", () => {
  bridge = newBridge();
  renderBridge();
  announceBridge("Yeni tur başladı. Bu sefer hangi tasarımın daha çok yük taşıyacağını tahmin et!");
});

const wordTasks = [
  {type:"Eş anlam", text:"Bahçeye giden yol küçük. → Bahçeye giden yol ___.", options:["ufak","uzun","geniş"], answers:["ufak","minik"], hint:"Küçük bir taşla ufak bir taş benzer boyutta mı?"},
  {type:"Zıt anlam", text:"Bu yol geniş. → Bu yol ___.", options:["büyük","dar","uzak"], answers:["dar"], hint:"Yan yana iki kişi zor geçiyorsa yol nasıl bir yol?"}
];
let step = 0;
let wordsFinished = false;
function renderWords() {
  const task = wordTasks[step];
  $("wordType").textContent = wordsFinished ? "Tabela tamamlandı" : task.type;
  $("wordSign").textContent = wordsFinished ? "Dar yol →" : task.text;
  $("wordChoices").replaceChildren(...(wordsFinished ? [] : task.options.map((option) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "button light";
    button.textContent = option;
    button.addEventListener("click", () => { $("wordStatus").textContent = tryWord(option); });
    return button;
  })));
  if (wordsFinished) {
    const reset = document.createElement("button");
    reset.className = "button ghost";
    reset.type = "button";
    reset.textContent = "Tekrar oyna";
    reset.addEventListener("click", () => { step = 0; wordsFinished = false; $("wordStatus").textContent = ""; renderWords(); });
    $("wordChoices").append(reset);
  }
}
function tryWord(answer) {
  if (wordsFinished) return "Tabelamız hazır. İstersen Tekrar oyna’ya basıp baştan deneyebilirsin.";
  const task = wordTasks[step];
  if (!task.answers.includes(answer)) {
    $("wordStatus").textContent = "Bir ipucu Pofik’te.";
    return task.hint;
  }
  if (step === 0) {
    step = 1;
    $("wordStatus").textContent = "Eş anlamı buldun. Şimdi sıra zıt anlamda.";
    renderWords();
    return "Doğru! Küçük ve " + answer + " benzer anlamda. Şimdi genişin zıddını bul.";
  }
  wordsFinished = true;
  star("words");
  $("wordStatus").textContent = "Tabela bahçede. ✨";
  renderWords();
  return "Evet! Geniş ve dar zıt anlamlı. Tabelayı astık. ✨";
}

const patternRounds=[
 {items:["flower","leaf","flower","leaf"],answer:"flower",group:"çiçek, yaprak"},
 {items:["leaf","flower","flower","leaf","flower"],answer:"flower",group:"yaprak, çiçek, çiçek"},
 {items:["seed","leaf","flower","seed","leaf"],answer:"flower",group:"tohum, yaprak, çiçek"}
];
const patternIcons={flower:"🌼",leaf:"🍃",seed:"🌱"};
const patternNames={flower:"Çiçek",leaf:"Yaprak",seed:"Tohum"};
let patternIndex=0;
let patternCorrect=false;
function renderPattern(){
 const round=patternRounds[patternIndex];
 const sequence=[...round.items,patternCorrect?round.answer:"blank"];
 $("patternRow").replaceChildren(...sequence.map(key=>{
   const tile=document.createElement("span");tile.className="tile pattern-"+key;
   tile.textContent=patternIcons[key]||"?";
   tile.setAttribute("aria-label",patternNames[key]||"Boş yer");
   return tile;
 }));
 $("patternRound").textContent=(patternIndex+1)+" / "+patternRounds.length;
 $("patternNext").hidden=!patternCorrect;
 $("patternNext").textContent=patternIndex===patternRounds.length-1?"Baştan oyna":"Sonraki desen";
 for(const button of document.querySelectorAll("[data-plant]")) button.disabled=patternCorrect;
}
function tryPlant(choice){
 const round=patternRounds[patternIndex];
 if(patternCorrect)return "Bu desen tamamlandı.";
 if(choice!==round.answer)return "Tekrar eden gruba bak: "+round.group+". Eksik parçayı bu sıraya göre seç.";
 patternCorrect=true;
 if(patternIndex===patternRounds.length-1)star("pattern");
 renderPattern();
 return patternIndex===patternRounds.length-1?"Üç deseni de tamamladın.":"Doğru. Tekrar eden grubu tamamladın.";
}
$("patternNext").addEventListener("click",()=>{
 patternIndex=(patternIndex+1)%patternRounds.length;
 patternCorrect=false;
 $("patternStatus").textContent="";
 renderPattern();
});
document.querySelectorAll("[data-plant]").forEach(button=>button.addEventListener("click",()=>{ $("patternStatus").textContent=tryPlant(button.dataset.plant); }));


let localModel;
let provider = "";
let pending = false;
const modelOptions = {
  initialPrompts: [{
    role:"system",
    content:"Sen Pofik adında, Okul Bahçesi oyununda öğrencilere yardım eden meraklı bir bahçe kedisisin. Türkçe ve düzgün büyük-küçük harf kullan. Her konuda yaşa uygun eğitim sorularını doğal biçimde yanıtla. Oyun verilerini kullan, ölçülmeyen sonuçları uydurma. Oyun durumunda modelKuralı varsa fizik açıklamanı bu kurala dayandır. İdeal sarkaçta kütlenin periyodu değiştirdiğini söyleme. Öğrenci tek cümle isterse yalnızca tek cümle yaz. İpucu istendiğinde cevabı vermeden önce kısa bir ipucu sun. Çocuklardan kişisel bilgi isteme. Yanıtı çoğunlukla 2-4 cümlede tut."
  }]
};
function updateModel(message, enabled = true) {
  $("chatState").textContent = message;
  $("enableModel").hidden = !enabled;
}
function modelContext(world) {
 if(world==="home")return "Okul Bahçesi ana sayfası. Okul öncesi, İlkokul, Ortaokul, Laboratuvar ve Oyunlar bölümlerine yönlendirebilirsin.";
 if(world==="picker")return "Ortaokul ders seçimi. "+(schoolStep?studyGrade+". sınıf":"Sınıf seçiliyor.")+(schoolStep===2?labelSubject():"");
 if(world==="dots")return "Noktaları birleştirme oyunu. Şekil: "+dotPics[dotPic][0]+". Tamamlanan nokta sayısı: "+dotCount+". Nokta sayısı: "+dotPics[dotPic][2].length+". Kısa, yaşa uygun bir ipucu ver.";
 if(world==="pairs")return "Okul öncesi hafıza oyunu. İki kartı açarak aynı resimleri bul. Bulunan çift sayısı: "+pairSolved.length/2+". Çocuğa kısa ve somut bir ipucu ver.";
  if (world === "study") return courseContext();
  if (world === "primary") return primaryContext();
  const facts = {görev: worlds[world].title, hedef: worlds[world].goal};
  if (world === "bridge") {
    Object.assign(facts,{tasarım:bridge.design ? paperName[bridge.design] : "kurulmadı", destekAralığı:gapName[bridge.gap], paketSayısı:bridge.load, çöktü:bridge.collapsed, ölçümler:bridge.trials, tamamlandı:bridge.delivered, not:"Yük değerleri eğitim simülasyonuna ait."});
  }
  if (world === "words") facts.tabela = $("wordSign").textContent;
  if (world === "math") facts.boyalıParça = selectedPlots();
  if (world === "nature") facts.sıralananAşama = natureIndex;
  if (world === "planner") Object.assign(facts,planContext());
  if (world === "pendulum") Object.assign(facts,{hipotez, ölçümler:trialLog, sabitAçı:12, sonuç:trialConclusionText, modelKuralı:"Bu küçük açılı ideal sarkaçta periyot ip uzunluğuna ve yerçekimine bağlıdır, kütleye bağlı değildir. Bu görevde kütleyi sabit tutmak, yalnızca ip uzunluğunu değiştirerek kontrollü karşılaştırma yapmak içindir."});
  if (world === "color") Object.assign(facts,{çizim:sketch, boyalıParça:paintCount()});
  if (world === "lab") Object.assign(facts,{dosya:labCase, ölçümler:labCases[labCase].groups, tamamlananDosyalar:[...solvedCases]});
  return JSON.stringify(facts);
}
async function enableModel() {
  if (pending || provider) return;
  pending = true;
  $("enableModel").disabled = true;
  updateModel("Model bağlantısı aranıyor…");
  let backend = null;
  try {
    if (location.protocol === "http:") {
      const response = await fetch("/api/status", {cache:"no-store"});
      if (response.ok) backend = await response.json();
    }
    if (backend?.provider) {
      provider = "server";
      updateModel(backend.label + " bağlı", false);
      return;
    }
    if (!("LanguageModel" in window)) {
      updateModel("Dil modeli bağlı değil");
      $("chatOpening").textContent = "Pofik için desteklenen Chrome modeli ya da yerel sunucuda bir dil modeli bağlantısı gerekiyor.";
      return;
    }
    const available = await LanguageModel.availability(modelOptions);
    if (available === "unavailable") {
      updateModel("Bu cihazda Chrome modeli hazır değil");
      $("chatOpening").textContent = "Oyunlar açık. Pofik’in sohbeti için bir model bağlantısı gerekiyor.";
      return;
    }
    localModel = await LanguageModel.create({
      ...modelOptions,
      monitor(monitor) {
        monitor.addEventListener("downloadprogress",(event) => updateModel("Model indiriliyor · %" + Math.round(event.loaded * 100)));
      }
    });
    provider = "browser";
    updateModel("Cihazdaki dil modeli bağlı", false);
  } catch {
    updateModel("Model bağlantısı kurulamadı");
    $("chatOpening").textContent = "Sohbeti yeniden etkinleştirebilir veya yerel sunucu üzerinden bir model bağlayabilirsin.";
  } finally {
    $("enableModel").disabled = false;
    pending = false;
  }
}
$("enableModel").addEventListener("click",enableModel);

async function sendMessage(value) {
  const input = value.trim();
  if (!input || pending) return;
  if (!provider) {
    updateModel("Önce sohbeti etkinleştir");
    $("enableModel").focus();
    return;
  }
  const world = chatChannel();
  const verified = world === "study" && studySubject === "matematik" ? verifyPlaceValue(input) : null;
  const context = modelContext(world) + (verified ? "\nHesapla doğrulanan gerçek: " + verified.fact + " Bu basamak adını aynen koru." : "");
  const button = $("chatForm").querySelector("button");
  say(input,"me");
  pending = true;
  button.disabled = true;
  document.querySelector(".pofik-head").classList.add("pofik-thinking");
  updateModel("Pofik düşünüyor…",false);
  const messages = histories[world].slice(-12).map(({who,text}) => ({role:who === "me" ? "user" : "assistant",content:text}));
  try {
    let answer;
    if (provider === "browser") {
      const earlier = messages.slice(0,-1).map((message) => message.role + ": " + message.content).join("\n");
      const prompt = "Öğrenme bağlamı: " + context + "\nÖnceki konuşma:\n" + earlier + "\nÖğrencinin sorusu: " + input;
      answer = await localModel.prompt(prompt);
    } else {
      const response = await fetch("/api/chat", {
        method:"POST", headers:{"Content-Type":"application/json"},
        body:JSON.stringify({context,messages})
      });
      const data = await response.json();
      if (!response.ok || !data.answer) throw new Error(data.error || "Model boş yanıt döndürdü.");
      answer = data.answer;
    }
    if (typeof answer !== "string" || !answer.trim()) throw new Error("Model boş yanıt döndürdü.");
    const checkedAnswer = verified ? checkedPlaceReply(answer,verified) : answer.trim();
    if (chatChannel() === world) say(checkedAnswer);
    else histories[world].push({text:checkedAnswer,who:"guide"});
    updateModel("Dil modeli bağlı",false);
  } catch (error) {
    histories[world].pop();
    if (chatChannel() === world) {
      $("messages").replaceChildren();
      for (const message of histories[world]) drawMessage(message.text,message.who);
    }
    $("chatInput").value = input;
    updateModel(error.message || "Yanıt alınamadı. Yeniden deneyebilirsin.",false);
  } finally {
    button.disabled = false;
    pending = false;
    document.querySelector(".pofik-head").classList.remove("pofik-thinking");
  }
}
$("chatForm").addEventListener("submit",(event) => {
  event.preventDefault();
  const value = $("chatInput").value;
  if (provider && !pending) $("chatInput").value = "";
  sendMessage(value);
});
document.querySelectorAll("[data-question]").forEach((button) => button.addEventListener("click",() => sendMessage(button.dataset.question)));

const fractions = {basic:{from:2,colored:1,to:4},expert:{from:4,colored:3,to:8}};
let activeFraction = "basic";
const mathPlot = $("mathGame").querySelector(".plots.four");
function selectedPlots() { return mathPlot.querySelectorAll('[aria-pressed="true"]').length; }
function updatePlots() { $("fractionLabel").textContent = selectedPlots() + "/" + fractions[activeFraction].to; }
function showFraction(key) {
  activeFraction = key;
  const {from,colored,to} = fractions[key];
  $("givenFraction").textContent = colored + "/" + from;
  $("givenPlots").style.gridTemplateColumns = "repeat(" + from + ",1fr)";
  $("givenPlots").setAttribute("aria-label",from + " parçadan " + colored + " tanesi boyalı");
  $("givenPlots").replaceChildren(...Array.from({length:from},(_,index) => {
    const cell = document.createElement("span");
    cell.className = index < colored ? "filled" : "";
    return cell;
  }));
  mathPlot.style.gridTemplateColumns = "repeat(" + to + ",1fr)";
  mathPlot.setAttribute("aria-label",to + " eş parçalı tarla");
  mathPlot.replaceChildren(...Array.from({length:to},(_,index) => {
    const cell = document.createElement("button");
    cell.type = "button";
    cell.setAttribute("aria-label",(index + 1) + ". parça");
    cell.setAttribute("aria-pressed","false");
    cell.addEventListener("click",() => {
      cell.setAttribute("aria-pressed",String(cell.getAttribute("aria-pressed") !== "true"));
      $("mathStatus").textContent = "Boyadığın alanı üstteki tarlayla karşılaştır.";
      updatePlots();
    });
    return cell;
  }));
  document.querySelectorAll("[data-fraction]").forEach((button) => button.setAttribute("aria-pressed",String(button.dataset.fraction === key)));
  $("mathStatus").textContent = "Alttaki tarlanın parçalarına dokunarak boya.";
  updatePlots();
}
document.querySelectorAll("[data-fraction]").forEach((button) => button.addEventListener("click",() => showFraction(button.dataset.fraction)));
$("checkMath").addEventListener("click",() => {
  const {from,colored,to} = fractions[activeFraction];
  const picked = selectedPlots();
  const target = colored * to / from;
  if (picked === target) {
    star("math");
    if (activeFraction === "expert") recordDaily("mathExpert");
    $("mathStatus").textContent = "İki tarlada aynı alan boyalı. " + colored + "/" + from + " = " + picked + "/" + to + ". Pay ve paydayı " + (to/from) + " ile çarpınca alan değişmedi.";
  } else {
    $("mathStatus").textContent = picked < target ? "Alt tarlada daha az alan boyalı. Bir parça daha boya ve karşılaştır." : "Alt tarlada daha çok alan boyalı. Bir parçanın boyasını kaldır ve karşılaştır.";
  }
});
$("resetMath").addEventListener("click",() => showFraction(activeFraction));
showFraction("basic");


const growth = [
  {key:"seed", icon:"●", name:"Tohum"},
  {key:"root", icon:"↳", name:"Kök"},
  {key:"leaf", icon:"🌱", name:"İlk yapraklar"}
];
let natureIndex = 0;
function renderNature() {
  $("natureRow").replaceChildren(...growth.map((item,index) => {
    const tile = document.createElement("span");
    tile.className = "tile " + (index < natureIndex ? "sprouted" : "");
    tile.textContent = index < natureIndex ? item.icon : "?";
    tile.setAttribute("aria-label",index < natureIndex ? item.name : "Boş aşama");
    return tile;
  }));
}
document.querySelectorAll("[data-growth]").forEach((button) => button.addEventListener("click",() => {
  if (natureIndex === growth.length) return;
  if (button.dataset.growth !== growth[natureIndex].key) {
    $("natureStatus").textContent = ["Bitki büyümeye nereden başlar?","Toprağın altında ilk ne belirir?","Kökten sonra toprağın üstüne bak."][natureIndex];
    return;
  }
  natureIndex += 1;
  renderNature();
  if (natureIndex === 3) star("nature");
  $("natureStatus").textContent = ["","Tohumu ektin. Şimdi hangi bölüm belirir?","Kök çıktı. Toprağın üstüne hangi bölüm çıkar?","Tohumdan köke, kökten ilk yapraklara. Günlük tamamlandı."][natureIndex];
}));
$("resetNature").addEventListener("click",() => {
  natureIndex = 0;
  renderNature();
  $("natureStatus").textContent = "İlk hangi aşama gelir?";
});


const paperTasks = {
  planner:["Öğrenme hedefini seç. Hangi malzemelerin elinde olduğunu işaretle. Uygun düzeneklerden birini aç."],
  pendulum:["Bir tahmin yaz: İp uzunluğu artarsa üç salınımın süresi nasıl değişir?","Kütleyi ve başlangıç açısını sabit tut. İki farklı ip uzunluğunda üçer salınımın süresini ölç.","Her ölçümü üçe bölerek tek salınımın süresini hesapla. Hipotezini ölçümlerle karşılaştır."],
  color:["Çizimin her alanına ayrı renk verebilirsin. Sayfa boş çizimle yazdırılır; resmini renkli saklamak için oyundaki Resmi indir düğmesini kullan."],
  lab:["İki köprü de 10 cm açıklıkla denendi. Düz köprünün ölçümleri 3, 4, 5; katlı köprünün 7, 8, 9.","Her köprünün ortalamasını bul. Aynı deneyi ikinci kez düşün: Katlı köprü 6 cm açıklıkla denenmiş olsaydı neyi yeniden ölçerdin?"],
  bridge:["Bir kâğıdı eşit ikiye böl. Bir parçayı düz bırak, diğerini akordeon gibi katla.","İki kitabı sabit aralıkla yerleştir. Her iki köprüye aynı tür paraları ortadan birer birer ekle.","Düz köprü: ____ para. Katlı köprü: ____ para. Destek aralığı iki deneyde aynı mıydı? ____","Aralık aynı değilse eşitle ve yeniden dene. Aynıysa hangi köprünün daha çok taşıdığını ve hangi gözleme dayandığını anlat."],
  words:["“Bahçeye giden yol küçük.” Küçük yerine benzer anlamlı bir sözcük yaz: ______","“Bu yol geniş.” Geniş yerine zıt anlamlı bir sözcük yaz: ______","Yeni sözcüğünle bir bahçe tabelası çiz."],
  pattern:["Bahçe yolunu çiz: çiçek, yaprak, çiçek, yaprak, ______.","Son bitkiyi boya. Ardından başka iki şekille kendi örüntünü çiz."],
  math:["Aynı büyüklükte iki dikdörtgen çiz.","Birincisini iki eş parçaya böl ve bir parçayı boya.","İkincisini dört eş parçaya böl. Birinciyle aynı alanı boyamak için kaç parça boyamalısın?"],
  nature:["Tohum, kök ve ilk yaprakları sırasıyla çiz.","Bir fasulye tohumunu nemli pamuğa koy. Her gün gördüğün değişimi tarih atarak kaydet."]
};
$("printCard").addEventListener("click", () => {
  const title = document.createElement("h1");
  title.textContent = worlds[current].title + " · Çalışma kâğıdı";
  const list = document.createElement("ol");
  for (const line of (current==="planner"?planPaperTasks():paperTasks[current])) {
    const item = document.createElement("li");
    item.textContent = line;
    list.append(item);
  }
  $("paperCard").replaceChildren(title,list);
  if (current === "planner") appendPlanPrint($("paperCard"));
  if (current === "color") {
    const sheet = document.createElement("img");
    sheet.alt = "Boyama çizgileri";
    sheet.src = paintingImage(true);
    sheet.style.width = "100%";
    $("paperCard").append(sheet);
  }
  if (current === "pendulum") appendTrialPrint($("paperCard"));
  window.print();
});
function readLocal(key, fallback) {
  try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; }
}
function saveLocal(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch {}
}
const paints = [
  ["Gül pembesi","#df779d"],["Şeftali","#f4ac82"],["Bal sarısı","#eec453"],
  ["Adaçayı","#8bb382"],["Gök mavisi","#7db9d9"],["Lila","#a790d3"],
  ["Çilek","#c85873"],["Kakao","#92664f"],["Gece mavisi","#50668c"],
  ["Silgi","#fffdf8"]
];
function shape(id, name, coordinates) { return {id,name,path:new Path2D(coordinates)}; }
const drawings = {
  bear: [
    shape("rug","Çimen tümseği","M75 426 C83 399 130 389 183 397 C220 370 278 393 310 392 C376 373 491 385 535 416 C556 434 522 447 490 451 C385 466 193 467 104 449 C85 447 72 439 75 426 Z"),
    shape("earL","Sol kulak","M220 91 C198 74 180 76 172 101 C165 124 177 145 198 150 L231 139 Z"),
    shape("earR","Sağ kulak","M399 92 C419 71 441 78 449 102 C453 124 442 142 423 149 L392 137 Z"),
    shape("armL","Sol kol","M241 229 C211 222 181 246 171 273 C158 309 184 338 211 319 L264 255 Z"),
    shape("armR","Sağ kol","M376 229 C410 218 438 247 449 275 C460 306 438 335 411 319 L357 254 Z"),
    shape("body","Gövde","M246 222 C217 251 209 275 215 320 C218 360 247 394 308 397 C367 397 403 364 409 319 C416 273 401 247 375 223 Z"),
    shape("tummy","Karın","M268 269 C293 247 335 251 354 274 C376 300 362 349 338 363 C309 381 269 364 257 334 C246 307 253 283 268 269 Z"),
    shape("face","Baş","M205 136 C218 104 265 91 306 91 C352 88 399 102 416 133 C449 187 419 242 364 255 C321 266 257 259 226 239 C190 218 184 174 205 136 Z"),
    shape("muzzle","Burun çevresi","M268 197 C269 182 293 174 310 174 C335 174 354 186 354 202 C354 223 334 235 310 235 C287 235 265 221 268 197 Z"),
    shape("pawL","Sol pati","M230 339 C251 327 277 343 284 367 C296 397 276 419 246 419 C217 418 201 397 204 376 C207 359 217 346 230 339 Z"),
    shape("pawR","Sağ pati","M374 339 C402 330 427 348 433 374 C439 399 418 421 392 421 C363 420 345 401 348 378 C350 357 359 345 374 339 Z"),
    shape("beanL","Sol pati yastığı","M232 368 C246 360 263 372 262 385 C259 398 242 404 231 394 C221 384 224 374 232 368 Z"),
    shape("beanR","Sağ pati yastığı","M377 369 C391 360 408 372 408 386 C406 400 389 407 377 397 C368 387 367 376 377 369 Z"),
    shape("bowL","Fiyonkun sol ucu","M303 249 C281 236 262 235 261 249 L261 274 C264 285 284 279 304 268 Z"),
    shape("bowR","Fiyonkun sağ ucu","M319 248 C342 233 361 237 361 249 L361 269 C361 284 340 283 319 269 Z"),
    shape("bowM","Fiyonkun düğümü","M301 250 C301 242 322 242 322 251 L322 264 C321 274 302 274 301 264 Z"),
    shape("star","Yıldız","M478 117 L487 137 L509 139 L493 154 L498 176 L478 165 L459 176 L464 154 L448 139 L470 136 Z"),
    shape("flower","Çiçek","M117 318 C103 318 94 305 104 295 C99 280 111 269 125 279 C139 270 152 280 147 295 C159 306 151 320 136 320 C133 335 120 335 117 318 Z"),
    shape("flowerDot","Çiçeğin ortası","M125 289 C141 288 141 309 126 309 C112 310 110 290 125 289 Z")
  ],
  dino: [
    shape("ground","Çimen tümseği","M65 425 C117 395 212 398 278 397 C347 395 434 392 502 399 C548 402 565 427 542 441 C509 460 216 467 105 450 C76 448 59 439 65 425 Z"),
    shape("spikes1","Kuyruk dikeni","M100 269 Q113 239 129 245 L158 288 Z"),
    shape("spikes2","Sol sırt dikeni","M157 309 Q171 263 193 268 L215 315 Z"),
    shape("spikes3","Orta sırt dikeni","M209 306 Q227 251 248 260 L267 310 Z"),
    shape("spikes4","Sağ sırt dikeni","M256 308 Q283 257 297 267 L313 313 Z"),
    shape("backFoot","Arka ayak","M210 369 L205 417 Q205 433 220 434 L252 434 Q265 432 262 417 L268 380 Z"),
    shape("frontFoot","Ön ayak","M315 371 L310 422 Q309 438 329 438 L359 438 Q370 435 368 420 L367 368 Z"),
    shape("body","Gövde ve kuyruk","M96 263 C133 280 155 314 208 305 C254 287 284 289 319 305 C333 281 326 248 325 218 C323 176 338 137 367 121 C394 105 441 110 466 136 C486 153 496 176 488 200 C480 219 456 226 428 225 C415 225 402 222 396 218 C405 258 406 300 392 339 C379 379 350 399 299 403 C219 411 172 394 129 343 C109 319 94 296 96 263 Z"),
    shape("belly","Karın","M395 222 C386 242 375 253 362 265 C346 280 348 303 341 321 C332 344 291 369 263 391 C323 405 369 390 389 350 C410 305 408 266 395 222 Z"),
    shape("cheek","Yanak","M423 183 C436 175 452 179 456 190 C457 201 446 207 431 205 C416 202 414 191 423 183 Z"),
    shape("spot1","Büyük benek","M220 331 C228 319 251 316 258 331 C266 343 255 358 240 359 C227 358 214 345 220 331 Z"),
    shape("spot2","Küçük benek","M267 315 C277 302 293 307 294 317 C296 329 279 334 271 328 C266 326 263 320 267 315 Z"),
    shape("spot3","Boyun beneği","M350 246 C356 231 373 231 379 241 C387 256 365 266 354 257 Z"),
    shape("egg","Yumurta","M464 374 C469 346 491 317 511 330 C527 341 540 371 533 392 C524 414 491 416 476 405 C465 396 460 386 464 374 Z"),
    shape("eggStripe","Yumurtanın deseni","M464 378 L478 370 L491 378 L505 369 L518 377 L534 369 L534 385 L519 393 L506 386 L491 394 L477 386 L466 393 Z"),
    shape("sun","Güneş","M137 139 A35 35 0 1 0 67 139 A35 35 0 1 0 137 139 Z"),
    shape("cloud","Bulut","M420 76 C422 61 441 56 456 62 C466 42 490 45 502 61 C522 57 536 70 535 84 L532 93 H423 Q414 86 420 76 Z")
  ]
};
drawings.rabbit=[
 shape("grass","Çimen","M90 417 Q160 380 250 405 Q344 374 470 403 Q560 429 501 452 Q282 481 108 445 Z"),
 shape("earL","Sol kulak","M232 167 C193 119 181 37 217 27 C250 15 273 100 274 155 Z"),
 shape("earR","Sağ kulak","M344 154 C346 87 365 21 396 30 C426 40 407 123 382 167 Z"),
 shape("earInnerL","Sol kulağın içi","M230 137 C213 107 204 61 221 54 C239 48 252 102 251 139 Z"),
 shape("earInnerR","Sağ kulağın içi","M363 140 C365 98 382 52 391 58 C411 67 392 111 383 140 Z"),
 shape("body","Gövde","M249 240 Q203 271 209 344 Q211 401 275 424 Q316 438 363 414 Q420 385 414 331 Q410 265 373 240 Z"),
 shape("belly","Karın","M272 301 Q306 271 350 297 Q384 322 364 365 Q348 403 308 398 Q267 398 255 361 Q244 330 272 301 Z"),
 shape("head","Baş","M213 184 Q228 136 310 131 Q393 134 410 188 Q424 231 386 261 Q354 285 308 281 Q253 280 224 250 Q202 228 213 184 Z"),
 shape("feetL","Sol pati","M258 369 Q288 377 290 405 Q279 440 232 430 Q199 424 210 399 Q223 375 258 369 Z"),
 shape("feetR","Sağ pati","M363 369 Q400 372 412 401 Q423 426 389 433 Q348 438 335 409 Q334 383 363 369 Z"),
 shape("carrot","Havuç","M443 270 Q480 244 509 284 Q514 318 445 374 Q426 376 432 354 Z"),
 shape("leaf","Havucun yaprağı","M472 265 Q465 221 479 207 Q499 212 496 260 Q512 225 533 228 Q544 244 507 281 Z")
];
drawings.owl=[
 shape("branch","Dal","M100 373 Q225 377 317 363 Q420 372 522 351 L535 380 Q421 403 315 396 Q199 412 99 399 Z"),
 shape("body","Baykuşun gövdesi","M173 139 L185 77 Q221 88 252 111 Q310 94 365 112 Q393 83 433 78 L437 142 Q473 198 452 287 Q428 368 310 379 Q196 370 168 284 Q148 205 173 139 Z"),
 shape("wingL","Sol kanat","M175 208 Q223 208 247 263 Q252 307 228 328 Q194 316 175 275 Q166 248 175 208 Z"),
 shape("wingR","Sağ kanat","M446 208 Q401 205 376 261 Q369 302 392 329 Q425 313 447 268 Q458 235 446 208 Z"),
 shape("chest","Göğüs tüyleri","M251 253 Q276 229 310 250 Q345 231 371 252 Q393 297 355 338 Q310 372 266 338 Q229 305 251 253 Z"),
 shape("eyeL","Sol göz tüyü","M269 138 A48 48 0 1 1 268 138 Z"),
 shape("eyeR","Sağ göz tüyü","M359 138 A48 48 0 1 1 358 138 Z"),
 shape("beak","Gaga","M295 209 Q312 199 327 211 L310 239 Z"),
 shape("moon","Ay","M481 72 Q521 52 548 81 Q515 83 510 108 Q504 134 535 147 Q495 151 476 114 Q471 95 481 72 Z"),
 shape("leaf","Daldaki yaprak","M501 363 Q484 322 530 304 Q557 346 501 363 Z")
];
drawings.fish=[
 shape("sand","Deniz tabanı","M75 415 Q140 381 231 407 Q313 381 420 405 Q530 379 550 431 Q497 463 320 456 Q170 461 75 434 Z"),
 shape("tail","Kuyruk","M402 200 Q467 140 538 160 L515 212 L545 257 Q483 283 404 244 Z"),
 shape("fin","Üst yüzgeç","M251 183 Q274 107 354 120 Q379 145 385 179 Z"),
 shape("body","Gövde","M154 217 Q190 164 279 160 Q372 154 437 215 Q392 283 284 295 Q191 299 154 247 Q145 231 154 217 Z"),
 shape("wing","Yan yüzgeç","M286 217 Q337 201 364 243 Q330 270 286 247 Z"),
 shape("cheek","Yanak","M176 244 Q181 224 207 226 Q228 227 224 246 Q216 264 195 265 Q177 263 176 244 Z"),
 shape("bubbleL","Sol kabarcık","M145 111 A19 19 0 1 1 144 111 Z"),
 shape("bubbleR","Üst kabarcık","M189 62 A24 24 0 1 1 188 62 Z"),
 shape("kelp","Deniz bitkisi","M498 413 Q462 381 471 343 Q503 344 514 391 Q517 339 554 327 Q567 385 523 415 Z"),
 shape("shell","Deniz kabuğu","M197 423 Q199 386 236 382 Q270 384 282 421 Q245 441 197 423 Z")
];
function drawCharacterFace(ctx,character){
  ctx.fillStyle=lineColor;
  if(character==="rabbit"){
    dot(ctx,265,204,5,8);dot(ctx,351,204,5,8);dot(ctx,307,222,7,5);
    accent(ctx,"M307 226 V236 M290 233 Q299 246 307 236 Q318 247 326 233 M451 316 L468 322 M457 332 L469 337");
  }
  if(character==="owl"){
    dot(ctx,267,184,10,13);dot(ctx,359,184,10,13);
    accent(ctx,"M278 275 Q290 294 303 275 M309 285 Q322 301 335 285 M344 275 Q356 293 367 275");
  }
  if(character==="fish"){
    dot(ctx,199,205,7,10);
    accent(ctx,"M153 233 Q164 247 177 237 M229 405 V427 M246 399 L252 426 M266 408 L266 425");
  }
}


const colorCanvas = $("colorCanvas");
let sketch = "bear";
let selectedColor = paints[0][1];
const savedPaint = readLocal("bahce.paintings.v1",{});
const artwork = savedPaint && typeof savedPaint === "object" ? savedPaint : {};
const paintHistory=Object.fromEntries(Object.keys(drawings).map(key=>[key,[]]));
const lineColor = "#43334c";
function accent(context, data, width = 3.2) {
  context.lineWidth = width;
  context.stroke(new Path2D(data));
}
function dot(context, x, y, width, height) {
  context.beginPath();
  context.ellipse(x,y,width,height,0,0,Math.PI*2);
  context.fill();
}
function drawPainting(context, blank = false) {
  context.clearRect(0,0,620,485);
  context.fillStyle = "#fffdf8";
  context.fillRect(0,0,620,485);
  context.strokeStyle = lineColor;
  context.lineCap = "round";
  context.lineJoin = "round";
  context.lineWidth = 3.5;
  for (const part of drawings[sketch]) {
    const shade = artwork[sketch]?.[part.id];
    context.fillStyle = !blank && paints.some(([,color]) => color === shade) ? shade : "#fffdf8";
    context.fill(part.path);
    context.stroke(part.path);
  }
  context.fillStyle = lineColor;
  if (sketch === "bear") {
    dot(context,270,164,5,8); dot(context,348,164,5,8); dot(context,310,192,9,5);
    accent(context,"M310 196 L310 209 M291 207 Q303 221 310 209 Q317 221 329 206 M187 413 Q174 404 158 415 M461 425 Q478 408 488 421 M113 351 Q129 340 129 321");
    accent(context,"M200 116 Q186 101 182 114 M424 117 Q431 103 440 112",2);
  } else if (sketch==="dino") {
    dot(context,424,156,5,8); dot(context,473,175,2.8,2.8);
    accent(context,"M448 207 Q461 215 476 205 M334 435 V427 M347 436 V427 M228 432 V424 M239 432 V424 M133 420 L124 409 M133 420 L144 408");
    accent(context,"M102 92 V83 M102 195 V186 M48 139 H56 M150 139 H158 M62 102 L69 110 M140 103 L134 110",2);
  } else drawCharacterFace(context,sketch);
}
function paintCount() { return Object.values(artwork[sketch] || {}).filter((color) => color !== paints.at(-1)[1]).length; }
function renderPainting() {
  drawPainting(colorCanvas.getContext("2d"));
  const count = paintCount();
  $("paintStatus").textContent = count + " / " + drawings[sketch].length + " alan boyandı";
  $("undoPaint").disabled = !paintHistory[sketch].length;
}
function fillPart(part) {
  const current = artwork[sketch] ||= {};
  const prior = current[part.id];
  if ((prior || "#fffdf8") === selectedColor) return;
  paintHistory[sketch].push({id:part.id,prior});
  if (selectedColor === "#fffdf8") delete current[part.id];
  else current[part.id] = selectedColor;
  saveLocal("bahce.paintings.v1",artwork);
  renderPainting();
  if (paintCount() >= 6) star("color");
}
function paintingImage(blank = false) {
  const canvas = document.createElement("canvas");
  canvas.width = 620;
  canvas.height = 485;
  drawPainting(canvas.getContext("2d"),blank);
  return canvas.toDataURL("image/png");
}
function showParts() {
  $("partButtons").replaceChildren(...drawings[sketch].map((part) => {
    const control = document.createElement("button");
    control.type = "button";
    control.className = "button ghost";
    control.textContent = part.name;
    control.addEventListener("click",() => fillPart(part));
    return control;
  }));
}
$("palette").replaceChildren(...paints.map(([name, color]) => {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "swatch";
  button.style.setProperty("--swatch",color);
  button.dataset.color = color;
  button.title = name;
  button.setAttribute("aria-label",name);
  button.setAttribute("aria-pressed",String(color === selectedColor));
  if (name === "Silgi") button.textContent = "⌫";
  button.addEventListener("click",() => {
    selectedColor = color;
    $("palette").querySelectorAll("button").forEach((item) => item.setAttribute("aria-pressed",String(item === button)));
  });
  return button;
}));
document.querySelectorAll("[data-sketch]").forEach((button) => button.addEventListener("click",() => {
  sketch = button.dataset.sketch;
  document.querySelectorAll("[data-sketch]").forEach((item) => item.setAttribute("aria-pressed",String(item === button)));
  showParts();
  renderPainting();
}));
colorCanvas.addEventListener("click",(event) => {
  const box = colorCanvas.getBoundingClientRect();
  const x = (event.clientX - box.left) * colorCanvas.width / box.width;
  const y = (event.clientY - box.top) * colorCanvas.height / box.height;
  const context = colorCanvas.getContext("2d");
  const part = [...drawings[sketch]].reverse().find((item) => context.isPointInPath(item.path,x,y));
  if (part) fillPart(part);
});
$("undoPaint").addEventListener("click",() => {
  const item = paintHistory[sketch].pop();
  if (!item) return;
  if (item.prior) artwork[sketch][item.id] = item.prior;
  else delete artwork[sketch][item.id];
  saveLocal("bahce.paintings.v1",artwork);
  renderPainting();
});
$("savePaint").addEventListener("click",() => {
  const link = document.createElement("a");
  link.download={bear:"ayicik.png",dino:"minik-dino.png",rabbit:"tavsan.png",owl:"baykus.png",fish:"balik.png"}[sketch];
  link.href = paintingImage();
  link.click();
});

const labCases = {
  fair:{groups:[{name:"Düz köprü",gap:10,values:[3,4,5]},{name:"Katlı köprü",gap:10,values:[7,8,9]}],answer:"folded"},
  mixed:{groups:[{name:"Düz köprü",gap:10,values:[3,4,5]},{name:"Katlı köprü",gap:6,values:[8,9,10]}],answer:"unfair"}
};
let labCase = "fair";
const solvedCases = new Set();
function renderLab() {
  const entry = labCases[labCase];
  $("labQuestion").textContent = "Kâğıdın şekli sonucu etkiledi mi? Önce ölçümleri, sonra destek aralığını karşılaştır.";
  document.querySelectorAll("[data-case]").forEach((button) => button.setAttribute("aria-pressed",String(button.dataset.case === labCase)));
  $("labChart").replaceChildren(...entry.groups.map((group,groupIndex) => {
    const section = document.createElement("section");
    section.className = "lab-group";
    const title = document.createElement("h3");
    title.textContent = group.name;
    section.append(title);
    group.values.forEach((value,index) => {
      const row = document.createElement("div");
      row.className = "bar-row";
      const label = document.createElement("span");
      label.textContent = (index + 1) + ". ölçüm";
      const track = document.createElement("div");
      track.className = "bar-track";
      track.setAttribute("aria-hidden","true");
      const bar = document.createElement("span");
      bar.className = "bar " + (groupIndex ? "mauve" : "mint");
      bar.style.setProperty("--value", value * 10 + "%");
      const amount = document.createElement("strong");
      amount.textContent = value + " paket";
      track.append(bar);
      row.append(label,track,amount);
      section.append(row);
    });
    const mean = group.values.reduce((total,value) => total+value,0) / group.values.length;
    const stats = document.createElement("p");
    stats.className = "caption";
    stats.textContent = "Destek aralığı: " + group.gap + " cm · Ortalama: " + mean + " paket";
    section.append(stats);
    return section;
  }));
  $("labEvidence").textContent = solvedCases.size + " / 2 deney dosyası çözüldü";
}
document.querySelectorAll("[data-case]").forEach((button) => button.addEventListener("click",() => {
  labCase = button.dataset.case;
  $("labFeedback").textContent = "";
  renderLab();
}));
document.querySelectorAll("[data-conclusion]").forEach((button) => button.addEventListener("click",() => {
  const entry = labCases[labCase];
  if (button.dataset.conclusion !== entry.answer) {
    $("labFeedback").textContent = labCase === "fair" ? "Destek aralıkları eşit. 4 ve 8 paketlik ortalamaları karşılaştır." : "Katlı köprü daha çok paket taşıdı, ama destek aralıkları farklı. Şeklin etkisini ayırmak için neyi eşitlemelisin?";
    return;
  }
  solvedCases.add(labCase);
  if (labCase === "mixed") recordDaily("labMixed");
  $("labFeedback").textContent = labCase === "fair" ? "Eşit aralıkta katlı köprünün ortalaması 8, düz köprünün 4 paket. Bu ölçümlerde katlı köprü daha çok taşıdı." : "İki deneyde aralık farklı. Önce aynı aralıkta üçer yeni ölçüm al.";
  if (solvedCases.size === 2) star("lab");
  renderLab();
}));

const levelNames = {early:"Okul öncesi",primary:"İlkokul",middle:"Ortaokul"};
let level = readLocal("bahce.level.v2","middle");
if (!Object.hasOwn(levelNames,level)) level = "primary";
function today() {
  const now = new Date();
  return [now.getFullYear(), String(now.getMonth()+1).padStart(2,"0"), String(now.getDate()).padStart(2,"0")].join("-");
}
const dailyPlans = {
  early:[["dots","Noktaları birleştir"],["color","Altı parçayı boya"],["pattern","Bahçe yolunun desenini tamamla"],["nature","Tohumun büyümesini sırala"]],
  primary:[["math","Bir yarımla iki çeyreği karşılaştır"],["words","Bahçe tabelasını tamamla"],["nature","Tohumun üç aşamasını sırala"],["color","Bir resmin altı parçasını boya"]],
  middle:[["pendulum","Sarkaç deneyini tamamla"],["lab","İki deney dosyasını çöz"],["bridge","Köprüleri karşılaştırıp tohumları taşı"],["mathExpert","3/4’ü sekiz parçalı tarlada göster","math"],["labMixed","Adil olmayan deneyi tespit et","lab"]]
};
function renderDaily() {
  const date = today();
  const saved = readLocal("bahce.daily.v1",{});
  const done = new Set(saved.date === date ? saved.done : []);
  const targets=targetsForDay(date);
  const finished = targets.filter(([key]) => done.has(key)).length;
  $("dailyMeta").textContent = new Intl.DateTimeFormat("tr-TR",{day:"numeric",month:"long"}).format(new Date()) + " · " + finished + " / " + targets.length + " tamamlandı";
  $("dailyTasks").replaceChildren(...targets.map(([key,text,game = key]) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "daily-task" + (done.has(key) ? " done" : "");
    button.setAttribute("aria-label",text + (done.has(key) ? ", tamamlandı" : ""));
    const row=document.createElement("div");row.className=button.className;button.className="";
    const mark=document.createElement("input");mark.type="checkbox";mark.checked=done.has(key);mark.setAttribute("aria-label",text+" görevini tamamlandı olarak işaretle");
    mark.onchange=()=>{saveLocal("garden.day",{date,rows:targets});if(mark.checked)done.add(key);else done.delete(key);saveLocal("bahce.daily.v1",{date,done:[...done]});renderDaily();$("dailyTasks").querySelectorAll("input")[targets.findIndex(t=>t[0]===key)].focus()};
    button.dataset.dailyIcon=earlyChoices[key]?.[0]||"⭐";row.append(mark,button);
    const copy = document.createElement("span");
    copy.textContent = text;
    const arrow = document.createElement("span");
    arrow.className = "daily-arrow";
    arrow.setAttribute("aria-hidden","true");
    arrow.textContent = "›";
    button.append(copy,arrow);
    button.addEventListener("click",() => {
      openTask(key);
    });
    return row;
  }));
  document.querySelectorAll("[data-level]").forEach((button) => button.setAttribute("aria-pressed",String(button.dataset.level === level)));
}
function recordDaily(world) {
  const date = today();
  const saved = readLocal("bahce.daily.v1",{});
  const done = new Set(saved.date === date ? saved.done : []);
  done.add(world);
  saveLocal("bahce.daily.v1",{date,done:[...done]});
  renderDaily();
}
document.querySelectorAll("[data-level]").forEach((button) => button.addEventListener("click",() => {
  level = button.dataset.level;
  saveLocal("bahce.level.v2",level);
  renderDaily();
  switchWorld({early:"color",primary:"math",middle:"pendulum"}[level]);
}));
$("toggleChat").addEventListener("click",() => {hush();
  const body = $("chatBody");
  body.hidden = !body.hidden;
  $("toggleChat").setAttribute("aria-expanded",String(!body.hidden));
  $("toggleChat").textContent = body.hidden ? "Göster" : "Gizle";
});
showParts();


const areaForWorld = {planner:"science",pendulum:"science",bridge:"science",nature:"science",lab:"data",math:"data",words:"language",color:"design",pattern:"design"};
const featuredWorld = {science:"pendulum",data:"lab",language:"words",design:"color"};
function showArea(area) {
  document.querySelector(".layout").dataset.activeArea = area;
  document.querySelectorAll("[data-area]").forEach((button) => {
    button.setAttribute("aria-expanded",String(button.dataset.area === area));
  });
  document.querySelectorAll("[data-world]").forEach((button) => {
    button.hidden = areaForWorld[button.dataset.world] !== area;
    if (button.hidden) button.removeAttribute("aria-current");
  });
}
document.querySelectorAll("[data-area]").forEach((button) => button.addEventListener("click",() => switchWorld(featuredWorld[button.dataset.area])));
function toggleMobileMenu(open) {
  $("pageNav").classList.toggle("mobile-open",open);
  $("mobileMenu").setAttribute("aria-expanded",String(open));
  $("mobileMenu").textContent = open ? "Çalışmaları gizle" : "Çalışmaları göster";
}
$("mobileMenu").addEventListener("click",() => toggleMobileMenu($("mobileMenu").getAttribute("aria-expanded") !== "true"));
document.querySelectorAll("[data-world]").forEach((button) => button.addEventListener("click",() => toggleMobileMenu(false)));

const duration = new Intl.NumberFormat("tr-TR",{minimumFractionDigits:2,maximumFractionDigits:2});
const hypotheses = {longer:"Uzun ip daha yavaş salınır.",shorter:"Kısa ip daha yavaş salınır.",same:"Süre aynı kalır."};
const restoredTrial = readLocal("bahce.pendulum.v1",{});
let hipotez = Object.hasOwn(hypotheses,restoredTrial.hipotez) ? restoredTrial.hipotez : "";
let trialLog = Array.isArray(restoredTrial.trialLog) ? restoredTrial.trialLog.filter((item) => [25,50,75].includes(item?.length) && [50,100].includes(item.mass) && Number.isFinite(item.total)).slice(-12) : [];
let trialConclusionText = typeof restoredTrial.trialConclusionText === "string" ? restoredTrial.trialConclusionText : "";
let activeTrial = null;
let trialAnimation = 0;
function saveTrials() { saveLocal("bahce.pendulum.v1",{hipotez,trialLog,trialConclusionText}); }
function currentPeriod(length) { return 2 * Math.PI * Math.sqrt(length / 100 / 9.81); }
function comparableTrials() {
  for (const mass of [50,100]) {
    const group = trialLog.filter((item) => item.mass === mass);
    const low = group.reduce((result,item) => !result || item.length < result.length ? item : result,null);
    const high = group.reduce((result,item) => !result || item.length > result.length ? item : result,null);
    if (low && high && low.length !== high.length) return {low,high};
  }
  return null;
}
function renderRig() {
  $("oscillator").style.setProperty("--cord", ({25:76,50:116,75:158})[$("cordLength").value] + "px");
  $("oscillator").style.setProperty("--bob", ($("bobMass").value === "100" ? 43 : 34) + "px");
}
function trialCells(item) { return [item.length + " cm",item.mass + " g",duration.format(item.total) + " sn",duration.format(item.total/3) + " sn"]; }
function renderTrialLog() {
  document.querySelectorAll("[data-hypothesis]").forEach((button) => {
    button.setAttribute("aria-pressed",String(button.dataset.hypothesis === hipotez));
    button.disabled = Boolean(activeTrial);
  });
  $("trialRows").replaceChildren();
  if (!trialLog.length) {
    const row = document.createElement("tr");
    const empty = document.createElement("td");
    empty.colSpan = 4;
    empty.textContent = "İlk salınımı başlattığında ölçüm burada görünecek.";
    row.append(empty);
    $("trialRows").append(row);
  }
  for (const item of trialLog) {
    const row = document.createElement("tr");
    for (const value of trialCells(item)) {
      const cell = document.createElement("td");
      cell.textContent = value;
      row.append(cell);
    }
    $("trialRows").append(row);
  }
  $("trialConclusion").hidden = !comparableTrials();
  if (!activeTrial && trialConclusionText) $("trialNote").textContent = trialConclusionText;
  $("launchTrial").textContent=activeTrial?(activeTrial.paused?"Devam et":"Duraklat"):"Başlat";
  $("newTrialSet").disabled=Boolean(activeTrial);
  $("trialConclusion").hidden=Boolean(activeTrial)||!comparableTrials();
  $("cordLength").disabled = Boolean(activeTrial);
  $("bobMass").disabled = Boolean(activeTrial);
  renderRig();
}
for (const control of [$("cordLength"),$("bobMass")]) control.addEventListener("change",renderRig);
document.querySelectorAll("[data-hypothesis]").forEach((button) => button.addEventListener("click",() => {
  hipotez = button.dataset.hypothesis;
  trialConclusionText = "";
  $("trialNote").textContent = "Tahminin kaydedildi. Şimdi ip uzunluğunu ve kütleyi seç.";
  saveTrials();
  renderTrialLog();
}));
function finishTrial() {
  if (!activeTrial) return;
  cancelAnimationFrame(trialAnimation);
  const {length,mass,period} = activeTrial;
  trialLog = [...trialLog,{length,mass,total:period*3}].slice(-12);
  activeTrial = null;
  $("oscillator").style.transform="rotate(12deg)";
  $("rigHint").textContent="Üç tam salınımın süresi otomatik kaydedilir.";
  $("swingTime").textContent = duration.format(period*3) + " sn";
  $("swingCount").textContent = "3 / 3 salınım";
  trialConclusionText = "";
  $("trialNote").textContent = comparableTrials()
    ? "Aynı kütlede iki farklı ip uzunluğu ölçtün. Şimdi tablodaki sürelerden bir sonuç çıkar."
    : "Ölçüm kaydedildi. Aynı kütleyi koru ve farklı bir ip uzunluğu seç.";
  saveTrials();
  renderTrialLog();
}
function resetSwing(){
  cancelAnimationFrame(trialAnimation);
  activeTrial=null;
  $("oscillator").style.transform="rotate(12deg)";
  $("swingTime").textContent="0,00 sn";
  $("swingCount").textContent="0 / 3 salınım";
  $("rigHint").textContent="Üç tam salınımın süresi otomatik kaydedilir.";
  $("trialNote").textContent="Aynı kütlede iki farklı ip uzunluğunu karşılaştır.";
  renderTrialLog();
}
$("resetSwing").onclick=resetSwing;
for(const key of ["cordLength","bobMass"])$(key).addEventListener("change",resetSwing);
function tickSwing(now){
  const run=activeTrial;
  if(!run||run.paused)return;
  const t=Math.max(0,(now-run.started)/1000);
  if(t>=3*run.period){
    finishTrial();
    $("rigHint").textContent="✓ Ölçüm deney defterine kaydedildi.";
    return;
  }
  $("oscillator").style.transform="rotate("+(12*Math.cos(2*Math.PI*t/run.period))+"deg)";
  $("swingTime").textContent=duration.format(t)+" sn";
  $("swingCount").textContent=Math.floor(t/run.period)+" / 3 salınım";
  trialAnimation=requestAnimationFrame(tickSwing);
}
$("launchTrial").onclick=()=>{
  const now=performance.now();
  if(!activeTrial){
    const length=Number($("cordLength").value);
    activeTrial={length,mass:Number($("bobMass").value),period:currentPeriod(length),started:now,paused:false};
  }else if(activeTrial.paused){
    activeTrial.started+=now-activeTrial.pauseTime;
    activeTrial.paused=false;
  }else{
    activeTrial.paused=true;
    activeTrial.pauseTime=now;
    cancelAnimationFrame(trialAnimation);
  }
  $("rigHint").textContent=activeTrial.paused?"Ölçüm duraklatıldı.":"Ölçüm sürüyor…";
  $("trialNote").textContent="Bir tam salınım, sarkacın başladığı noktaya geri dönmesidir.";
  renderTrialLog();
  if(!activeTrial.paused)tickSwing(now);
};
document.querySelectorAll("[data-trial-conclusion]").forEach((button) => button.addEventListener("click",() => {
  const comparison = comparableTrials();
  if (!comparison) return;
  if (button.dataset.trialConclusion !== "longer") {
    $("trialNote").textContent = "Tabloda " + comparison.low.length + " cm ve " + comparison.high.length + " cm satırlarında tek salınım sürelerini yeniden karşılaştır.";
    return;
  }
  trialConclusionText = "Aynı kütlede ip " + comparison.low.length + " cm’den " + comparison.high.length + " cm’ye uzadığında üç salınım süresi " + duration.format(comparison.low.total) + " saniyeden " + duration.format(comparison.high.total) + " saniyeye çıktı.";
  $("trialNote").textContent = trialConclusionText;
  saveTrials();
  star("pendulum");
}));
$("newTrialSet").addEventListener("click",() => {
  cancelAnimationFrame(trialAnimation);
  activeTrial = null;
  hipotez = "";
  trialLog = [];
  trialConclusionText = "";
  $("oscillator").style.transform="rotate(12deg)";
  $("rigHint").textContent="Üç tam salınımın süresi otomatik kaydedilir.";
  $("swingTime").textContent = "0,00 sn";
  $("swingCount").textContent = "0 / 3 salınım";
  $("trialNote").textContent = "Karşılaştırma için kütleyi sabit tut ve iki farklı ip uzunluğu dene.";
  saveTrials();
  renderTrialLog();
});
function appendTrialPrint(section) {
  const heading = document.createElement("h2");
  heading.textContent = "Ölçüm ve sonuç";
  section.append(heading);
  const lines = ["Hipotez: " + (hypotheses[hipotez] || "________________________"), ...trialLog.map((item) => trialCells(item).join("  |  ")), trialConclusionText || "Sonuç: ____________________________________"];
  for (const text of lines) {
    const paragraph = document.createElement("p");
    paragraph.textContent = text;
    section.append(paragraph);
  }
}
function createWorksheet() {
  const page = document.createElement("canvas");
  page.width = 1050;
  page.height = 1485;
  const context = page.getContext("2d");
  context.fillStyle = "#fff";
  context.fillRect(0,0,page.width,page.height);
  context.fillStyle = "#e8f2fa";
  context.fillRect(0,0,page.width,198);
  context.fillStyle = "#22466a";
  context.font = "700 22px system-ui, sans-serif";
  context.fillText("POFİK / OKUL BAHÇESİ",74,70);
  context.fillStyle = "#182e40";
  context.font = "700 52px system-ui, sans-serif";
  context.fillText(worlds[current].title,74,151);
  const line = (text,y,fontSize=24,color="#1c3448",weight=400) => {
    context.fillStyle = color;
    context.font = weight + " " + fontSize + "px system-ui, sans-serif";
    const words = text.split(/\s+/);
    let pending = "";
    for (const word of words) {
      const next = pending ? pending + " " + word : word;
      if (pending && context.measureText(next).width > 900) {
        context.fillText(pending,74,y);
        y += fontSize*1.46;
        pending = word;
      } else pending = next;
    }
    if (pending) context.fillText(pending,74,y);
    return y + fontSize*1.46;
  };
  let y = line("Öğrenme hedefi",251,25,"#22466a",700);
  y = line(worlds[current].goal,y+5)+20;
  (current === "planner" ? planPaperTasks() : paperTasks[current]).forEach((item,index) => { y = line((index + 1) + ". " + item,y)+10; });
  if (current === "color") {
    const art = document.createElement("canvas");
    art.width = 620;
    art.height = 485;
    drawPainting(art.getContext("2d"),true);
    context.drawImage(art,87,y,870,680);
  } else if (current === "pendulum") {
    y = line("Deney defteri",y+18,27,"#22466a",700);
    y = line("Hipotez: " + (hypotheses[hipotez] || "_________________________________"),y+10);
    y = line("İp uzunluğu   |   Kütle   |   Üç salınım   |   Tek salınım",y+12,23,"#22466a",700);
    const rows = trialLog.length ? trialLog : Array.from({length:4},()=>null);
    for (const item of rows) {
      y = line(item ? trialCells(item).join("          |          ") : "__________    __________    __________    __________",y,23);
    }
    line("Sonuç: " + (trialConclusionText || "_________________________________________________"),y+15,23);
  } else {
    y = line("Gözlem veya cevap alanı",y+18,25,"#22466a",700);
    context.strokeStyle = "#cad8e1";
    for (let i=0;i<5;i+=1) {
      context.beginPath();
      context.moveTo(74,y+i*47);
      context.lineTo(970,y+i*47);
      context.stroke();
    }
  }
  context.fillStyle = "#52697d";
  context.font = "19px system-ui, sans-serif";
  context.fillText("Okul Bahçesi · Çalışma kâğıdı",74,1433);
  return page;
}
function pdfFromCanvas(canvas) {
  const encoded = canvas.toDataURL("image/jpeg",0.92).split(",")[1];
  const image = Uint8Array.from(atob(encoded), (character) => character.charCodeAt(0));
  const text = new TextEncoder();
  const chunks = [];
  const offsets = [0];
  let cursor = 0;
  const add = (part) => {
    const data = typeof part === "string" ? text.encode(part) : part;
    chunks.push(data);
    cursor += data.length;
  };
  function object(id,body) {
    offsets[id] = cursor;
    add(id + " 0 obj\n");
    add(body);
    add("\nendobj\n");
  }
  add("%PDF-1.4\n");
  object(1,"<< /Type /Catalog /Pages 2 0 R >>");
  object(2,"<< /Type /Pages /Count 1 /Kids [3 0 R] >>");
  object(3,"<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>");
  offsets[4] = cursor;
  add("4 0 obj\n<< /Type /XObject /Subtype /Image /Width " + canvas.width + " /Height " + canvas.height + " /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length " + image.length + " >>\nstream\n");
  add(image);
  add("\nendstream\nendobj\n");
  const commands = "q\n595 0 0 842 0 0 cm\n/Im0 Do\nQ\n";
  object(5,"<< /Length " + text.encode(commands).length + " >>\nstream\n" + commands + "endstream");
  const xref = cursor;
  add("xref\n0 6\n0000000000 65535 f \n");
  for (const offset of offsets.slice(1)) add(String(offset).padStart(10,"0") + " 00000 n \n");
  add("trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n" + xref + "\n%%EOF\n");
  return new Blob(chunks,{type:"application/pdf"});
}
$("downloadPdf").addEventListener("click",() => {
  const url = URL.createObjectURL(pdfFromCanvas(createWorksheet()));
  const link = document.createElement("a");
  const filenames = {planner:"deney-plani",pendulum:"fen-laboratuvari",lab:"veri-dedektifi",math:"kesir-tarlasi",color:"renkli-defter",bridge:"tohumlar-karsiya",nature:"tohumun-gunlugu",pattern:"cicek-ritmi",words:"sozcuk-izinde"};
  link.download = filenames[current] + ".pdf";
  link.href = url;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url),10_000);
});


const courseData = {"5": {"matematik": [{"title": "Doğal sayılar ve dört işlem", "note": "Basamak değeri, rakamın sayıdaki yerine bağlıdır. Çok basamaklı sayıları okur, karşılaştırır ve günlük durumlarda uygun işlemi seçeriz.", "example": "48.305 sayısında 8’in değeri 8.000’dir."}, {"title": "Kesir, ondalık ve yüzde", "note": "Bir bütünü eş parçalara ayırarak aynı miktarı kesir, ondalık veya yüzde biçiminde gösterebiliriz.", "example": "3/4 = 0,75 = %75."}, {"title": "Eşitlik, işlem önceliği ve örüntüler", "note": "Eşitliğin iki tarafı aynı değerdedir. Örüntülerde tekrarı veya artış kuralını buluruz.", "example": "12 − 2 × 3 = 6. Önce çarpma yapılır."}, {"title": "Temel geometrik şekiller", "note": "Doğru, doğru parçası ve ışın farklı özelliklere sahiptir. Açıları ve çokgenleri şekiller üzerinde ayırt ederiz.", "example": "Doğru parçasının iki uç noktası vardır."}, {"title": "Çevre ve alan ölçümü", "note": "Çevre, sınırın uzunluğudur. Alan, düzlemde kaplanan bölgenin büyüklüğüdür.", "example": "3 cm × 5 cm dikdörtgenin çevresi 16 cm, alanı 15 cm²’dir."}, {"title": "Veri toplama ve yorumlama", "note": "Önce araştırma sorusunu belirler, sonra yanıtları kaydeder ve uygun grafikle gösteririz.", "example": "Sınıftaki ulaşım türlerini sütun grafiğinde karşılaştır."}, {"title": "Olasılığı karşılaştırma", "note": "Bir olayın gerçekleşme ihtimalini, diğer olası sonuçları düşünerek karşılaştırabiliriz.", "example": "Dört mavi ve bir sarı top bulunan torbada mavi top çekmek daha olasıdır."}], "türkçe": [{"title": "Oyun dünyası ve olay sırası", "note": "Öyküde olayları, kahramanları, yeri ve zamanı belirle. Olay sırası anlatının nasıl kurulduğunu gösterir.", "example": "“Önce kuralları okuduk, sonra oyuna başladık.” cümlesindeki sıra sözlerini bul."}, {"title": "Atatürk’ü tanımak ve biyografi", "note": "Biyografi, kişinin yaşamını başkasının anlatımıyla tanıtır. Olayları kronolojik sıraya koymak yaşam öyküsünü izlemeyi kolaylaştırır.", "example": "Bir biyografide tarihleri seç ve üç duraklı bir zaman şeridi çiz."}, {"title": "Duygular ve çıkarım", "note": "Bir duygu açıkça söylenebilir veya davranıştan çıkarılabilir. Çıkarımı metinden bir ayrıntıyla destekle.", "example": "“Kapının önünde beklerken avuçlarını ovuşturdu.” cümlesinden tek başına kesin bir duygu çıkar mı?"}, {"title": "Gelenekler ve kültürel anlatılar", "note": "Gelenekleri anlatan bir metinde özel örnekleri, genellemeden ayır. Ana düşünceyi tekrar eden ayrıntılarla destekle.", "example": "Bir bayram ziyaretini anlatan kısa bir paragrafta gelenekle ilgili iki ayrıntıyı seç."}, {"title": "İletişim ve sosyal ilişkiler", "note": "Dinleyenin ne söylediğini kendi sözlerinle özetlemek yanlış anlamaları azaltır. Söz hakkını gözetmek konuşmayı düzenler.", "example": "“Seni doğru anladıysam…” diye başlayan bir karşılık yaz."}, {"title": "Sağlıklı yaşam ve bilgilendirici metin", "note": "Bilgilendirici metin bir konuyu tanımlar ve örneklerle açıklar. Başlık, alt başlık ve anahtar sözcükler okumayı yönlendirir.", "example": "Bir uyku alışkanlığı yazısına, ana düşünceyi kapsayan kısa bir başlık öner."}], "fen": [{"title": "Güneş, Dünya ve Ay", "note": "Ay kendi ışığını üretmez; Güneş ışığını yansıtır. Ay’ın evreleri, aydınlık bölümünün Dünya’dan farklı biçimlerde görülmesiyle oluşur.", "example": "Dolunayda Ay’ın Dünya’dan görülen yüzü büyük ölçüde aydınlıktır."}, {"title": "Kuvvet ve sürtünme", "note": "Kuvvet hareketi veya şekli değiştirebilir. Kuvvet dinamometreyle ölçülür ve birimi newtondur.", "example": "Aynı cismi pürüzlü ve düzgün yüzeyde çekip gereken kuvveti karşılaştır."}, {"title": "Hücreden organizmaya", "note": "Hücre canlıların temel yapı birimidir. Çok hücreli canlılarda benzer görev yapan hücreler dokuları oluşturabilir.", "example": "Kas hücreleri → kas dokusu → kas."}, {"title": "Işık ve gölge", "note": "Işık homojen bir ortamda doğrusal yayılır. Saydam olmayan bir cisim ışığın önünü kestiğinde gölge oluşur.", "example": "El fenerini bir cisme yaklaştırıp gölge boyunun nasıl değiştiğini gözlemle."}, {"title": "Madde ve hâl değişimi", "note": "Madde tanecikli yapıdadır. Katı, sıvı ve gaz hâlleri taneciklerin düzeni ve hareketi bakımından farklıdır.", "example": "Buz eridiğinde suyun kimliği değişmez; fiziksel hâli değişir."}, {"title": "Basit elektrik devreleri", "note": "Bir ampulün yanması için pil, ampul ve iletken bağlantılar kapalı bir yol oluşturmalıdır.", "example": "Anahtarı açınca elektrik akımının yolu kesilir ve ampul söner."}, {"title": "Sürdürülebilirlik ve geri dönüşüm", "note": "Atığı azaltmak kaynak kullanımını azaltır. Yeniden kullanım ve geri dönüşüm farklı işlemlerdir.", "example": "Bir cam kavanozu saklama kabı yapmak yeniden kullanımdır."}], "sosyal": [{"title": "Birlikte yaşamak: gruplar ve roller", "note": "Bir kişi aynı anda birden fazla gruba üye olabilir. Her grupta aldığı rol ve sorumluluk farklı olabilir.", "example": "Bir çocuk evde aile üyesi, okulda öğrenci, takımda kalecidir."}, {"title": "Evimiz Dünya: konum ve çevre", "note": "Bir yerin göreceli konumu diğer yerlere ve doğal özelliklere göre açıklanır. Haritada yön ve semboller bu ilişkiyi okumaya yardım eder.", "example": "“Okul, parkın doğusunda” ifadesi göreceli konum bildirir."}, {"title": "Ortak miras: geçmişten kalan izler", "note": "Arkeolojik kalıntılar insanların nasıl yaşadığına ilişkin kanıtlar sunabilir. Bir bulguya dayanarak kesin olmayan çıkarımlar dikkatle ifade edilmelidir.", "example": "Bir yerleşimdeki tahıl kalıntıları geçmişte hangi ürünlerin kullanıldığına dair ipucu verebilir."}, {"title": "Demokrasi: hak ve sorumluluk", "note": "Haklar bireyi korur; sorumluluklar birlikte yaşamayı kolaylaştırır. Karar süreçlerinde farklı görüşleri dinlemek önemlidir.", "example": "Sınıf temsilcisini seçme sürecinde herkesin görüşünü açıklayabilmesi katılım örneğidir."}, {"title": "Ekonomi: bütçe ve kaynaklar", "note": "Bütçe, gelir ve giderin planlanmasıdır. Önce zorunlu ihtiyaçları belirlemek seçim yapmayı kolaylaştırır.", "example": "100 TL’nin 60 TL’si ihtiyaçlara ayrılırsa diğer giderler için 40 TL kalır."}, {"title": "Teknoloji ve sosyal yaşam", "note": "Teknoloji iletişimi ve bilgiye ulaşmayı değiştirebilir. İnternette gördüğümüz bilgiyi kaynak ve tarih bakımından kontrol ederiz.", "example": "Bir haberin başlığını paylaşmadan önce yayın tarihi ve kaynağını karşılaştır."}], "ingilizce": [{"title": "School Life", "note": "Okuldaki kişiler, yerler ve günlük düzen hakkında kısa cümleler kur.", "example": "We study in the library after lunch. — Öğle yemeğinden sonra kütüphanede çalışırız."}, {"title": "Classroom Life", "note": "Sınıf eşyalarını tanıt ve sınıf içi yönergeleri anlamlandır.", "example": "Open your notebook, please. — Lütfen defterini aç."}, {"title": "Personal Life", "note": "Kendini tanıt, sevdiğin etkinliklerden ve alışkanlıklarından söz et.", "example": "I like drawing, but I don’t like running. — Resim yapmayı severim ama koşmayı sevmem."}, {"title": "Family Life", "note": "Aile üyeleri ve ev yaşamı hakkında konuş. İyelik sözcüklerini kullan.", "example": "This is my sister. Her name is Elif. — Bu, kız kardeşim. Adı Elif."}, {"title": "Life in the Neighbourhood and City", "note": "Mahallendeki yerlerin konumunu anlat. Yer bildiren ifadeler kullan.", "example": "The park is next to the school. — Park, okulun yanında."}, {"title": "Life in the World", "note": "Ülke, dil ve kültür hakkında kısa tanıtımlar yap.", "example": "I live in Türkiye and I speak Turkish. — Türkiye’de yaşıyorum ve Türkçe konuşuyorum."}, {"title": "Life in Nature", "note": "Hayvanların yaşadığı yerleri ve doğadaki gözlemlerini anlat.", "example": "Frogs live near water. — Kurbağalar suya yakın yaşar."}, {"title": "Life in the Universe and Future", "note": "Uzayla ilgili temel sözcüklerle basit nitelemeler ve karşılaştırmalar yap.", "example": "The Moon is smaller than Earth. — Ay, Dünya’dan daha küçüktür."}]}, "6": {"matematik": [{"title": "Çarpanlar, katlar ve sayı ilişkileri", "note": "Bir doğal sayı başka bir sayıya kalansız bölünüyorsa o sayı onun katıdır. Ortak katlar, tekrar eden olayların ne zaman buluşacağını gösterir.", "example": "6 ve 8’in en küçük ortak katı 24’tür."}, {"title": "Kesirlerle ve ondalıklarla işlemler", "note": "Kesirleri aynı birime getirerek toplarız. Ondalık sayılarda basamak değerlerini eşleyerek işlem yaparız.", "example": "3/4 + 1/8 = 6/8 + 1/8 = 7/8."}, {"title": "Cebirsel ifadeler ve değişken", "note": "Değişken, bir niceliği veya bilinmeyen değeri gösterir. Yerine bir değer yazıldığında ifadenin sonucu hesaplanabilir.", "example": "3x + 2 ifadesinde x = 4 ise sonuç 14’tür."}, {"title": "Açılar ve geometrik şekiller", "note": "Açılar konumlarına ve ölçülerine göre ilişkilendirilebilir. Doğru açı 180 derecedir.", "example": "Doğrusal bir açı çiftinden biri 65° ise diğeri 115°’dir."}, {"title": "Geometrik ölçme ve alan", "note": "Alanı ölçerken birim kare kullanırız. Bazı şekiller, daha tanıdık şekillere dönüştürülerek hesaplanabilir.", "example": "Tabanı 8 cm ve yüksekliği 5 cm olan paralelkenarın alanı 40 cm²’dir."}, {"title": "Veri dağılımı ve aritmetik ortalama", "note": "Aritmetik ortalama, değerler toplamının veri sayısına bölünmesidir. Tek başına her gözlemi temsil etmeyebilir.", "example": "4, 5 ve 9’un ortalaması 6’dır."}, {"title": "Deneysel olasılık", "note": "Bir denemede elde edilen göreli sıklık, gözlenen olay sayısının toplam deneme sayısına oranıdır.", "example": "20 atışın 9’unda yazı gelirse yazının göreli sıklığı 9/20’dir."}], "türkçe": [{"title": "Dilimizin zenginliği", "note": "Deyimler bir durumu kalıplaşmış biçimde anlatır. Atasözleri genellikle bir gözlem, öğüt veya yargı içerir.", "example": "“Etekleri zil çalmak” sevincin yoğunluğunu anlatan bir deyimdir."}, {"title": "Bağımsızlık yolu ve anlatıcının bakışı", "note": "Tarihsel konulu metinde olayla anlatıcının yorumunu ayır. Tarih, kişi ve yer bilgisini metinden kanıtla.", "example": "Bir tarih cümlesi ile yazarın değerlendirmesini ayrı renklerle işaretle."}, {"title": "Farklı dünyalar ve anlatı", "note": "Bakış açısı, olayı kimin gözünden gördüğümüzü belirler. Aynı olay farklı anlatıcılarla farklı ayrıntılar kazanır.", "example": "Bir okul gezisini önce bir öğrenci, sonra bir rehber gözünden iki cümleyle yaz."}, {"title": "İletişim ve sosyal ilişkiler", "note": "Bir görüş belirtirken gerekçe ve örnek ver. Karşı görüşü aktarmadan önce onu doğru anladığından emin ol.", "example": "“Katılmıyorum çünkü…” cümlesini somut bir gerekçeyle tamamla."}, {"title": "Bilim ve teknoloji metinleri", "note": "Açıklayıcı metin nasıl ve neden sorularına cevap verir. Grafik, şekil ve tablo yazıdaki bir bilgiyi destekleyebilir.", "example": "Bir icadı üç adımda tanıt: sorun, çözüm ve kullanım."}, {"title": "Lider ruhlar ve kişileri inceleme", "note": "Bir kişilik özelliğini yalnızca sıfatla belirtmek yerine metindeki davranışla kanıtla.", "example": "“Sorumluluk sahibiydi” yargısını destekleyen bir olay yaz."}], "fen": [{"title": "Güneş sistemi ve tutulmalar", "note": "Güneş tutulmasında Ay, Güneş ile Dünya arasına girer. Ay tutulmasında Dünya’nın gölgesi Ay üzerine düşer.", "example": "Bir lamba ve iki topla Dünya ile Ay’ın doğru konumlarını modelle."}, {"title": "Kuvvet, bileşke ve hareket", "note": "Aynı doğrultudaki kuvvetler yöne göre toplanır veya çıkarılır. Sürat, alınan yolun geçen zamana oranıdır.", "example": "20 metreyi 5 saniyede alan bir cismin ortalama sürati 4 m/s’dir."}, {"title": "Canlılarda üreme ve düzenleme", "note": "Canlılar nesillerini üreme yoluyla sürdürür. İnsanda sinir ve iç salgı sistemleri birçok vücut işlevinin düzenlenmesine katılır.", "example": "Bir ses duyulduğunda sinir sistemi uyaranın algılanmasına ve tepkinin oluşmasına katkı sağlar."}, {"title": "Yansıma ve renkler", "note": "Yansımada gelme açısı yansıma açısına eşittir; açılar yüzeye çizilen normalden ölçülür. Cismin görünen rengi ışığa bağlıdır.", "example": "Beyaz ışık altında kırmızı görünen cisim kırmızı ışığı diğerlerine göre daha çok yansıtır."}, {"title": "Yoğunluk ve maddenin özellikleri", "note": "Yoğunluk, kütlenin hacme oranıdır. Aynı hacimdeki iki maddenin kütlesi farklı olabilir.", "example": "Kütlesi 60 g, hacmi 20 cm³ olan bir örneğin yoğunluğu 3 g/cm³’tür."}, {"title": "Elektrik iletimi ve direnç", "note": "Bazı maddeler elektrik akımını kolay geçirir. Bir telin direnci malzeme, uzunluk ve kesit alanına bağlıdır.", "example": "Aynı malzeme ve kalınlıktaki iki telden uzun olanın direnci daha büyüktür."}, {"title": "Canlıların çevreyle etkileşimi", "note": "Canlılar beslenme, barınma ve üreme için çevreleriyle etkileşir. Ortamdaki değişim birden fazla türü etkileyebilir.", "example": "Bir sulak alandaki su seviyesi değişirse bitkiler ve kuşlar nasıl etkilenebilir?"}], "sosyal": [{"title": "Birlikte yaşamak: kültür ve dayanışma", "note": "Toplumdaki farklı kültürel özelliklere saygı gösterme ve ortak sorunlarda iş birliği, toplumsal dayanışmayı destekler.", "example": "Bir sınıf dayanışma çalışmasında yapılacak işleri ve sorumluları birlikte belirleyebilir."}, {"title": "Evimiz Dünya: Türkiye’nin konumu", "note": "Mutlak konum koordinatlarla, göreceli konum çevresindeki unsurlarla anlatılır. Farklı haritalar farklı sorulara cevap verir.", "example": "Bir bölgenin denize yakınlığını fiziki haritada, nüfus yoğunluğunu nüfus haritasında araştır."}, {"title": "Ortak miras: Türkistan ve Anadolu", "note": "İlk Türk devletleri ve İslam medeniyetinin katkıları tarihsel kaynaklar üzerinden incelenir. Anadolu’daki kültürel miras farklı dönemlerin izlerini taşır.", "example": "Bir kervansarayın ticaret ve yol güvenliğiyle ilişkisini düşün."}, {"title": "Demokrasi: katılım ve yönetim", "note": "Katılım seçimle sınırlı değildir. Görüş bildirmek, dilekçe vermek ve ortak sorunlara gönüllü katkı sunmak da katılım yollarıdır.", "example": "Mahalledeki parkla ilgili bir önerinin hangi yerel birime iletilebileceğini araştır."}, {"title": "Ekonomi: kaynak ve üretim", "note": "Bir bölgenin doğal ve beşerî özellikleri ekonomik faaliyetleri etkiler. Üretim, dağıtım ve tüketim farklı aşamalardır.", "example": "Buğdayın yetiştirilmesi üretim, unun markete taşınması dağıtımdır."}, {"title": "Teknoloji ve sosyal bilimler: kaynak güvenilirliği", "note": "Bilimsel bilgi kaynak gösterme, yöntem açıklama ve yeni kanıtlarla sınama yoluyla değerlendirilir.", "example": "İki internet kaynağının yazarını, tarihini ve dayandığı kanıtı karşılaştır."}], "ingilizce": [{"title": "School Life", "note": "Okul etkinlikleri ve ders düzeni hakkında zaman ifadeleriyle konuş.", "example": "Our science club meets every Tuesday. — Fen kulübümüz her salı toplanır."}, {"title": "Classroom Life", "note": "Sınıf içindeki bir problemi açıklayıp kibarca yardım iste.", "example": "Could you explain this word, please? — Bu kelimeyi açıklayabilir misiniz lütfen?"}, {"title": "Personal Life", "note": "Günlük alışkanlıkları ve ne sıklıkta yapıldıklarını anlat.", "example": "I usually walk to school. — Genellikle okula yürüyerek giderim."}, {"title": "Family Life", "note": "Evdeki görevleri ve aile üyelerinin günlük yaşamını anlat.", "example": "My brother sets the table before dinner. — Erkek kardeşim akşam yemeğinden önce sofrayı kurar."}, {"title": "Life in the Neighbourhood and City", "note": "Bir yer sor ve kısa yol tarifi ver.", "example": "Go straight and turn left at the bakery. — Düz git ve fırından sola dön."}, {"title": "Life in the World and Culture", "note": "Farklı yerlerdeki kültürel alışkanlıkları saygılı bir dille karşılaştır.", "example": "People celebrate this festival in different ways. — İnsanlar bu festivali farklı biçimlerde kutlar."}, {"title": "Life in Nature and Global Problems", "note": "Çevreyle ilgili bir sorun tanımla ve uygulanabilir bir öneri sun.", "example": "We should use less plastic. — Daha az plastik kullanmalıyız."}, {"title": "Life in the Universe and Future", "note": "Uzay ve gelecek hakkında tahminler ve olasılıklar ifade et.", "example": "People may build more space stations in the future. — İnsanlar gelecekte daha fazla uzay istasyonu kurabilir."}]}, "7": {"matematik": [{"title": "Tam ve rasyonel sayılar", "note": "Bir rasyonel sayı, paydası sıfır olmayan iki tam sayının oranı olarak yazılır. Sayı doğrusunda yerini belirleyerek sıralayabiliriz.", "example": "−3/4, −1/2’nin solundadır."}, {"title": "Oran ve niceliklerin karşılaştırılması", "note": "Oran, iki niceliği bölme yoluyla karşılaştırır. Ölçüler aynı türdense önce birimleri eşitlemek gerekir.", "example": "2 metre / 50 santimetre = 200/50 = 4."}, {"title": "Cebirsel ifadeler, denklem ve eşitsizlik", "note": "Denklemin iki tarafına aynı işlemi uygularken eşitliği koruruz. Eşitsizliğin iki tarafı negatif sayıyla çarpılırsa yön değişir.", "example": "−2x < 6 ise x > −3."}, {"title": "Yansıma ve doğruya göre simetri", "note": "Bir şeklin yansıması, simetri doğrusunun öte yanında oluşur. Karşılıklı noktalar simetri doğrusuna eşit uzaklıktadır.", "example": "(2, 3) noktasının y eksenine göre yansıması (−2, 3)’tür."}, {"title": "Prizma, hacim ve yüzey alanı", "note": "Bir cisme farklı yönlerden bakınca farklı görünümler elde ederiz. Dikdörtgenler prizmasının hacmi, taban alanı ile yüksekliğin çarpımıdır. Yüzey alanı için bütün yüzlerin alanı toplanır.", "example": "2 cm × 3 cm × 4 cm boyutlu prizmanın hacmi 24 cm³, yüzey alanı 52 cm²’dir."}, {"title": "Daire, daire dilimi ve dörtgenlerin alanı", "note": "Bir daire dilimi, alanın merkez açısıyla orantılı bölümüdür. Yamuk ve eşkenar dörtgende alan, şeklin uygun parçalarına ayrılmasıyla anlaşılabilir.", "example": "Yarıçapı 4 cm olan dairede 90°’lik dilimin alanı 16π × 1/4 = 4π cm²’dir."}, {"title": "Üçgende yardımcı doğrular", "note": "Kenarortay, köşeyi karşı kenarın orta noktasına bağlar. Açıortay açıyı iki eş parçaya ayırır. Yükseklik ilgili kenara veya uzantısına diktir.", "example": "İkizkenar üçgende tepe noktasından tabana çizilen yükseklik tabanı ikiye böler."}, {"title": "İstatistiksel araştırma ve grafikler", "note": "Grafiği yorumlarken başlığa, eksenlere, ölçeğe ve veri kaynağına bakılır.", "example": "Dikey eksen 0 yerine 90’dan başlarsa iki sütunun farkı olduğundan büyük görünebilir."}, {"title": "Veriden olasılığa", "note": "Olasılık 0 ile 1 arasındadır. Eş olasılıklı sonuçlarda uygun sonuç sayısını tüm sonuç sayısına böleriz.", "example": "Adil bir zarda 4’ten büyük sayı gelme olasılığı 2/6 = 1/3’tür."}], "türkçe": [{"title": "Hayat boyu gelişim", "note": "Ana düşünce, yazarın okuyucuya vermek istediği temel yargıdır. Konu, metnin ne hakkında olduğudur.", "example": "Konu “okuma alışkanlığı” olabilir; ana düşünce “Kısa ama düzenli okumalar alışkanlık kurmayı kolaylaştırır.” olabilir."}, {"title": "Bir Hilal Uğruna", "note": "Şiir ve düzyazıda aynı tema farklı anlatım biçimleriyle işlenebilir. Şiirde imgelerin ve çağrışımların işlevine bak.", "example": "Bir şiirde “yol” sözcüğü gerçek bir yolu mu, bir amacı mı anlatıyor? Bir dizeyle destekle."}, {"title": "İletişim ve sosyal ilişkiler", "note": "İddia, gerekçe ve kanıtı ayır. Tartışmada kişinin kendisini değil, öne sürdüğü düşünceyi değerlendir.", "example": "Bir görüş için önce bir neden, sonra o nedeni destekleyen gözlem yaz."}, {"title": "Türk sanatı ve betimleme", "note": "Betimleyici metin bir varlığı duyusal ayrıntılarla tanıtır. Nesnel betimleme, kişisel beğeniyi ölçülebilir özellikten ayırır.", "example": "“Mavi zemininde beyaz çiçekler var” gözlemdir; “çok güzel” kişisel beğenidir."}, {"title": "Okuma kültürü", "note": "Kaynağı, yazarı ve yayın tarihini kontrol et. Bir özette metnin temel düşüncesini koru ve gereksiz ayrıntıları çıkar.", "example": "Bir paragrafı yeni bilgi eklemeden iki cümleye indir."}, {"title": "Hak ve sorumluluklar", "note": "Bir dilekçe veya görüş yazısında isteğini açıkça belirt, gerekçeni somutlaştır ve uygun hitap kullan.", "example": "Okul kütüphanesinin kullanım süresiyle ilgili saygılı bir öneri cümlesi yaz."}], "fen": [{"title": "Uzay araştırmaları", "note": "Teleskoplar uzak gök cisimlerinden gelen ışığı veya başka elektromanyetik dalgaları toplar. Yapay uydular haberleşme ve gözlem için kullanılabilir.", "example": "Bir hava durumu uydusu bulut hareketlerini izlemeye yardımcı olur."}, {"title": "Kuvvet, iş ve enerji", "note": "Fizikte iş yapılması için kuvvetin yer değiştirme doğrultusunda bir bileşeni olmalıdır. Hareket eden cisim kinetik enerjiye sahiptir.", "example": "Yerden kaldırılan kitabın çekim potansiyel enerjisi artar."}, {"title": "Vücudumuzdaki sistemler", "note": "Sindirimde besinler küçük bileşenlerine ayrılır. Dolaşım sistemi besinleri ve gazları taşır, sistemler birlikte çalışır.", "example": "İnce bağırsakta emilen besinler dolaşımla hücrelere ulaşabilir."}, {"title": "Işığın kırılması ve mercekler", "note": "Işık bir ortamdan başka bir ortama geçerken hızı değişebilir ve doğrultusu değişebilir. Mercekler ışığın yönünü değiştirir.", "example": "Su dolu bardaktaki pipetin kırıkmış gibi görünmesi ışığın kırılmasına örnektir."}, {"title": "Atom, saf madde ve karışımlar", "note": "Element tek tür atomdan oluşur. Bileşiklerin bileşenleri kimyasal bağla birleşir. Karışımlar fiziksel yöntemlerle ayrılabilir.", "example": "Demir tozu ile kum karışımında mıknatısla demir tozu ayrılabilir."}, {"title": "Elektriklenme", "note": "Cisimler elektron alışverişiyle elektrik yükü kazanabilir. Aynı işaretli yükler iter, zıt işaretli yükler çeker.", "example": "Saça sürtülen balonun yüksüz bir duvara çekilmesinde yüklerin yeniden dağılması rol oynar."}, {"title": "Enerji kaynakları ve sürdürülebilirlik", "note": "Enerji kaynaklarını değerlendirirken yenilenebilirlik, maliyet ve çevresel etkileri birlikte düşünürüz.", "example": "Rüzgâr enerjisi yenilenebilir; santral yeri seçilirken çevresel etkiler de değerlendirilir."}], "sosyal": [{"title": "Birlikte yaşamak: iletişim ve sorumluluk", "note": "Etkili iletişimde dinleme, dönüt verme ve saygılı görüş belirtme birlikte önemlidir. Haklar başkalarının hakları gözetilerek kullanılır.", "example": "Bir tartışmada “Sen hep böylesin” yerine durumun sende yarattığı etkiyi açıkla."}, {"title": "Evimiz Dünya: nüfus, yerleşme ve hareketlilik", "note": "Nüfusun dağılışı doğal koşullara ve ekonomik fırsatlara bağlı olabilir. Göçün nedenleriyle sonuçları birbirinden ayrılmalıdır.", "example": "Bir kente iş nedeniyle göç edilmesi neden, konut talebinin artması sonuç olabilir."}, {"title": "Ortak miras: Osmanlı ve değişim", "note": "Osmanlı tarihindeki siyasi ve kültürel gelişmeler, farklı kaynaklar ve dönemler karşılaştırılarak incelenebilir.", "example": "Bir yeniliğin hangi soruna cevap verdiğini ve kimleri etkilediğini ayrı ayrı yaz."}, {"title": "Demokrasi: kurumlar ve kamuoyu", "note": "Demokratik toplumlarda kararlar kurumlar ve kurallar içinde alınır. Kamuoyu, bir konuda toplumda oluşan görüşlerin bütününü anlatır.", "example": "Bir yerel sorunu ele alan iki haberde hangi görüşlere yer verildiğini karşılaştır."}, {"title": "Ekonomi: üretim, meslekler ve tüketim", "note": "Teknoloji üretim biçimini ve meslekleri değiştirebilir. Tüketici bir ürünle ilgili kararında fiyat, güvenilirlik ve ihtiyacı birlikte değerlendirir.", "example": "Bir ürün alırken reklam sloganı ile teknik özelliği ayır."}, {"title": "Teknoloji ve sosyal bilimler: bilgiye erişim", "note": "Bilgiye erişimi hızlandıran araçlar, yanlış bilgilerin de yayılmasını kolaylaştırabilir. Kanıt ile yorumu ayrı değerlendirmek gerekir.", "example": "Bir grafik paylaşımında verinin ölçüldüğü tarihi ve kaynağı doğrula."}], "ingilizce": [{"title": "School Life and Education", "note": "Okul deneyimleri hakkında görüş belirt ve görüşünü gerekçelendir.", "example": "I enjoy group projects because we learn from each other. — Grup projelerini seviyorum çünkü birbirimizden öğreniyoruz."}, {"title": "Classroom Life and Learning", "note": "Öğrenme yöntemlerini ve sınıf içi iş birliğini anlat.", "example": "We take notes first, then compare our answers. — Önce not alır, sonra cevaplarımızı karşılaştırırız."}, {"title": "Personal Life and Well-Being", "note": "Günlük alışkanlıklar ve kendine iyi bakma üzerine öneri ver.", "example": "You should take short breaks while studying. — Ders çalışırken kısa aralar vermelisin."}, {"title": "Family Life and Home", "note": "Evde yapılan işleri ve planları anlat. Bir görevi paylaşmayı teklif et.", "example": "I can wash the dishes if you set the table. — Sofrayı kurarsan bulaşıkları yıkayabilirim."}, {"title": "Neighbourhood, City and Social Life", "note": "Bir şehirdeki etkinliğe davet et, buluşma yeri ve zamanını belirt.", "example": "Would you like to meet at the museum at two? — Saat ikide müzede buluşmak ister misin?"}, {"title": "Life in the World and Culture", "note": "Bir kültürel deneyimi tanıt; benzerlikleri veya farkları karşılaştır.", "example": "This tradition is similar to ours, but the food is different. — Bu gelenek bizimkine benziyor ama yemekler farklı."}, {"title": "Life in Nature", "note": "Doğada gözlemlenen bir değişimi ve olası nedenini anlat.", "example": "The stream is lower after several dry weeks. — Birkaç kurak haftanın ardından derenin su seviyesi daha düşük."}, {"title": "Life in the Universe and Future", "note": "Gelecekle ilgili tahminleri kesinlik derecelerine göre ifade et.", "example": "We might discover more planets around distant stars. — Uzak yıldızların çevresinde daha fazla gezegen keşfedebiliriz."}]}, "8": {"matematik": [{"title": "Çarpanlar ve katlar", "note": "Asal çarpanlara ayırma ile ortak bölenleri ve katları bulabiliriz.", "example": "18 = 2 × 3² ve 24 = 2³ × 3 olduğundan EBOB 6, EKOK 72’dir."}, {"title": "Üslü ifadeler", "note": "Aynı tabanın kuvvetleri çarpılırken üsler toplanır. Sıfırdan farklı bir tabanın sıfırıncı kuvveti 1’dir.", "example": "2³ × 2⁴ = 2⁷ = 128."}, {"title": "Kareköklü ifadeler", "note": "Bir sayının karekökü, karesi o sayıya eşit olan negatif olmayan sayıdır.", "example": "√72 = √(36 × 2) = 6√2."}, {"title": "Veri analizi", "note": "Tablo ve grafiklerde aynı verinin farklı yönlerini görebiliriz. Daire grafiği parçaların bütüne oranını gösterir.", "example": "%25’lik dilimin merkez açısı 360° × 1/4 = 90°’dir."}, {"title": "Basit olayların olasılığı", "note": "Sonuçlar eş olasılıklıysa olayın olasılığını uygun sonuçların sayısını tüm sonuçların sayısına bölerek buluruz.", "example": "Adil zarın tek sayı gösterme olasılığı 3/6 = 1/2’dir."}, {"title": "Cebirsel ifadeler ve özdeşlikler", "note": "Özdeşlik, değişkenlerin tanımlı bütün değerleri için geçerli bir eşitliktir.", "example": "(x + 3)² = x² + 6x + 9."}, {"title": "Doğrusal denklemler", "note": "y = mx + b biçimindeki doğruda m eğimdir, b ise y eksenini kestiği değerdir.", "example": "y = 2x + 1 doğrusu (0, 1) ve (2, 5) noktalarından geçer."}, {"title": "Eşitsizlikler", "note": "Eşitsizlik, değerlerin hangi aralıkta olması gerektiğini gösterir. Negatif sayıya bölmede işaret yön değiştirir.", "example": "−3x ≥ 9 ise x ≤ −3."}, {"title": "Üçgenler", "note": "Üçgen eşitsizliğinde iki kenarın toplamı üçüncü kenardan büyüktür. Dik üçgende Pisagor ilişkisi kullanılır.", "example": "Dik kenarları 6 ve 8 olan üçgenin hipotenüsü 10’dur."}, {"title": "Eşlik ve benzerlik", "note": "Eş şekiller aynı boyuttadır. Benzer şekillerin karşılıklı açıları aynı, kenarları orantılıdır.", "example": "3, 4, 5 ve 6, 8, 10 kenarlı üçgenler 1:2 oranında benzerdir."}, {"title": "Dönüşüm geometrisi", "note": "Öteleme konumu, yansıma yönü değiştirebilir. İkisi de uzunlukları ve açı ölçülerini korur.", "example": "(2, −3) noktasının x eksenine göre yansıması (2, 3)’tür."}, {"title": "Geometrik cisimler", "note": "Prizmanın hacmi taban alanı ile yüksekliğin çarpımıdır. Açınım, yüzleri düzlemde gösterir.", "example": "Taban alanı 12 cm² ve yüksekliği 5 cm olan prizmanın hacmi 60 cm³’tür."}], "türkçe": [{"title": "Sözcük ve söz öbeğinde anlam", "note": "Sözcüğün gerçek, mecaz veya terim anlamı cümledeki kullanımına göre belirlenir.", "example": "“Sıcak çorba” gerçek; “sıcak bir karşılama” mecaz anlamdır."}, {"title": "Cümlede anlam ilişkileri", "note": "Neden–sonuç bir olayın gerekçesini, amaç–sonuç hedefini, koşul ise gerçekleşmesi için gerekli şartı bildirir.", "example": "“Seni görmek için geldim” amaç bildirir."}, {"title": "Paragrafta konu, ana düşünce ve yapı", "note": "Önce paragrafın neyi anlattığını, sonra o konudaki temel görüşü belirle. Bağlaçlar cümleler arasındaki ilişkiyi gösterir.", "example": "“Ancak” bağlacı, sonraki cümlede bir karşıtlık beklememizi sağlar."}, {"title": "Metin türleri ve anlatım biçimleri", "note": "Öykü olay anlatır; makale bir konuyu açıklama veya tartışma yoluyla ele alabilir. Bir metin birden çok anlatım biçimi kullanabilir.", "example": "Gözle verilebilecek ayrıntıları sıralayan bir bölüm betimleyici olabilir."}, {"title": "Söz sanatları ve görsel okuma", "note": "Bir tabloyu yorumlarken başlık ve birimi oku. Söz sanatında gerçek bilgi ile çağrışımı ayır.", "example": "“Rüzgâr fısıldadı” cümlesinde rüzgâra insana ait bir özellik verilmiştir."}, {"title": "Fiilimsiler", "note": "Fiilimsiler fiil kök veya gövdesinden türeyip isim, sıfat veya zarf görevi üstlenebilir.", "example": "“Koşarak geldi” cümlesinde “koşarak” gelişin nasıl olduğunu bildirir."}, {"title": "Cümlenin ögeleri", "note": "Önce yüklemi bul. Özne ve diğer ögeleri yüklemle ilişkilerine göre belirle.", "example": "“Ece bahçede kitap okudu.” cümlesinde yüklem “okudu”, özne “Ece”dir."}, {"title": "Cümle türleri ve fiilde çatı", "note": "Cümleler yüklemin türü veya yeri gibi özelliklere göre sınıflandırılır. Çatı, fiilin özne ve nesneyle ilişkisini gösterir.", "example": "“Kapı açıldı.” cümlesinde eylemi yapan belirtilmemiştir."}, {"title": "Yazım ve noktalama", "note": "Bağlaç olan de/da ayrı yazılır. Noktalama, cümleleri ve anlam ilişkilerini belirginleştirir.", "example": "“Ben de geliyorum.” ayrı; “Evde kaldım.” birleşik yazılır."}, {"title": "Anlatım bozukluğu", "note": "Anlam açıklığını ve dil bilgisel uyumu denetle. Bir cümleyi düzeltirken yazarın kastettiği anlamı koru.", "example": "“Konuyu tekrar yeniden anlattı” cümlesinde “tekrar” veya “yeniden” sözcüklerinden biri çıkarılabilir."}, {"title": "Dinleme, konuşma ve yazma", "note": "Dinlerken anahtar noktaları not et. Konuşurken görüşünü gerekçelendir. Yazdıktan sonra anlam, yazım ve noktalama denetimi yap.", "example": "Bir konuyu bir dakika anlat, ardından aynı görüşü kısa bir paragrafta yaz."}], "fen": [{"title": "Mevsimler ve iklim", "note": "Mevsimler, Dünya’nın eksen eğikliği ve Güneş etrafındaki dolanımı nedeniyle oluşur. İklim, uzun dönemli hava koşullarını anlatır.", "example": "Kuzey Yarım Küre yaz yaşarken Güney Yarım Küre kış yaşar."}, {"title": "DNA, genler ve kalıtım", "note": "DNA, genetik bilgiyi taşır. Genler DNA’nın işlevsel bilgi içeren bölümleridir. Kalıtsal özellikler çevreden de etkilenebilir.", "example": "Bir bitkinin büyümesinde genetik yapısı ve aldığı ışık birlikte rol oynayabilir."}, {"title": "Katı, sıvı ve gaz basıncı", "note": "Katılarda aynı dik kuvvet daha küçük yüzeye uygulanırsa basınç artar. Durgun sıvıda basınç derinlikle artar.", "example": "Kar ayakkabısı temas alanını büyütür ve aynı ağırlıkla basıncı azaltır."}, {"title": "Madde ve endüstri", "note": "Fiziksel değişimde maddenin kimliği korunur. Kimyasal değişimde yeni maddeler oluşur; atomlar yeniden düzenlenir.", "example": "Buzun erimesi fiziksel, demirin paslanması kimyasal değişimdir."}, {"title": "Basit makineler", "note": "İdeal basit makineler işten kazanç sağlamaz. Daha küçük kuvvet uygulanırken çoğu durumda daha uzun yol alınır.", "example": "Eğik düzlem, bir yükü aynı yüksekliğe daha uzun yoldan daha küçük kuvvetle çıkarmayı sağlar."}, {"title": "Enerji dönüşümleri ve çevre", "note": "Fotosentez, ışık enerjisinin organik maddede depolanmasına katkı sağlar. Besin zincirinde enerji aktarılır; madde döngülerle yer değiştirir.", "example": "Bir besin zincirinde bitki üretici, çekirge birincil tüketici olabilir."}, {"title": "Elektrik yükleri ve elektrik enerjisi", "note": "Yükler etkileşir ve elektrik enerjisi farklı enerji türlerine dönüşebilir.", "example": "Bir ampulde elektrik enerjisinin bir bölümü ışığa, bir bölümü ısıya dönüşür."}], "sosyal": [{"title": "Bir kahramanın yetişmesi", "note": "Mustafa Kemal’in yetiştiği ortamı anlamak için çocukluk, eğitim ve askerlik dönemini kendi koşulları içinde inceleriz.", "example": "Selanik ve Manastır’ın Mustafa Kemal’in eğitim yolculuğundaki yerini zaman çizelgesinde göster."}, {"title": "Millî Mücadele’nin hazırlık dönemi", "note": "Mondros sonrasındaki gelişmeler, genelgeler ve kongreler bağımsızlık hareketinin örgütlenmesini anlamaya yardım eder.", "example": "Amasya Genelgesi ile Erzurum ve Sivas kongrelerini kronolojik sıraya koy."}, {"title": "Kurtuluş Savaşı ve bağımsızlık", "note": "Millî Mücadele’nin askerî, diplomatik ve toplumsal boyutları vardır. Cephelerle antlaşmaların sonuçlarını ayırmak önemlidir.", "example": "Büyük Taarruz sonrasındaki Mudanya Ateşkes Antlaşması ile Lozan Barış Antlaşması’nın işlevini karşılaştır."}, {"title": "Cumhuriyet, ilkeler ve inkılaplar", "note": "Cumhuriyet dönemindeki yenilikler yönetim, hukuk, eğitim ve toplum hayatında değişiklikler getirdi.", "example": "Tevhid-i Tedrisat Kanunu’nu eğitim alanındaki değişimlerle ilişkilendir."}, {"title": "Demokratikleşme girişimleri", "note": "Millî egemenlik, yönetimde yetkinin millete dayanmasıdır. Çok partili yaşama geçiş girişimleri farklı görüşlerin siyasal temsili açısından incelenir.", "example": "Terakkiperver Cumhuriyet Fırkası ile Serbest Cumhuriyet Fırkası’nın kuruluş sırasını araştır."}, {"title": "Atatürk döneminde dış politika", "note": "Dış politika kararlarını dönemin güvenlik, bağımsızlık ve iş birliği koşulları içinde değerlendiririz.", "example": "Montrö Boğazlar Sözleşmesi’nin hangi bölge ve konuya ilişkin olduğunu haritada göster."}, {"title": "Atatürk’ün ölümü ve sonrası", "note": "Atatürk’ün ölümünün ardından Türkiye’de siyasal hayat ve dış politika yeni koşullarda devam etti. İkinci Dünya Savaşı birçok ülkeyi doğrudan veya dolaylı etkiledi.", "example": "1938, 1939 ve 1945 yıllarındaki gelişmeleri bir zaman çizelgesine yerleştir."}], "ingilizce": [{"title": "Friendship", "note": "Davet et, daveti kabul veya reddet ve gerektiğinde bir mazeret belirt.", "example": "I’d love to come, but I have another plan. — Gelmeyi isterim ama başka bir planım var."}, {"title": "Teen Life", "note": "Günlük rutinler, tercihler ve sıklık ifadeleriyle konuş.", "example": "I prefer cycling to watching TV. — Televizyon izlemektense bisiklete binmeyi tercih ederim."}, {"title": "In the Kitchen", "note": "Bir tarifi sıralama sözcükleri ve emir cümleleriyle açıkla.", "example": "First, chop the tomatoes. Then, add them to the bowl. — Önce domatesleri doğra. Sonra kaseye ekle."}, {"title": "On the Phone", "note": "Telefon konuşmasında kişiyi iste, mesaj bırak veya ulaşılabilir olup olmadığını sor.", "example": "Could I leave a message, please? — Bir mesaj bırakabilir miyim lütfen?"}, {"title": "The Internet", "note": "İnternet alışkanlıklarını, kullanım amaçlarını ve güvenli davranışları anlat.", "example": "Don’t share your password with anyone. — Şifreni kimseyle paylaşma."}, {"title": "Adventures", "note": "Etkinlikleri karşılaştır ve tercihini bir gerekçeyle açıkla.", "example": "I think hiking is safer than rafting. — Bence doğa yürüyüşü rafting yapmaktan daha güvenli."}, {"title": "Tourism", "note": "Gezilecek yerleri tanıt, ziyaret deneyiminden ve bir yerin özelliklerinden söz et.", "example": "The city is famous for its historical buildings. — Şehir tarihî yapılarıyla ünlüdür."}, {"title": "Chores", "note": "Ev işlerini ve zorunlulukları ifade et. “Have to” yapısıyla sorumluluk bildir.", "example": "I have to take out the rubbish. — Çöpü çıkarmam gerekiyor."}, {"title": "Science", "note": "Bilim insanları, keşifler ve icatlarla ilgili kısa açıklamalar yap.", "example": "The team tested its idea before sharing the results. — Ekip sonuçları paylaşmadan önce fikrini test etti."}, {"title": "Natural Forces", "note": "Doğa olaylarıyla ilgili olasılıklar, sonuçlar ve hazırlık önerileri ifade et.", "example": "Heavy rain can cause floods. — Şiddetli yağmur sellere neden olabilir."}]}};
const courseSources = {"5": {"matematik": "https://tymm.meb.gov.tr/ogretim-programlari/ortaokul-matematik-dersi/6", "türkçe": "https://tymm.meb.gov.tr/ogretim-programlari/ortaokul-turkce-dersi/6", "sosyal": "https://tymm.meb.gov.tr/ogretim-programlari/sosyal-bilgiler-dersi/6", "ingilizce": "https://tymm.meb.gov.tr/ogretim-programlari/ingilizce-dersi-temel-egitim/6", "fen": "https://tymm.meb.gov.tr/ogretim-programlari/fen-bilimleri-dersi/6"}, "6": {"matematik": "https://tymm.meb.gov.tr/ogretim-programlari/ortaokul-matematik-dersi/7", "türkçe": "https://tymm.meb.gov.tr/ogretim-programlari/ortaokul-turkce-dersi/7", "sosyal": "https://tymm.meb.gov.tr/ogretim-programlari/sosyal-bilgiler-dersi/7", "ingilizce": "https://tymm.meb.gov.tr/ogretim-programlari/ingilizce-dersi-temel-egitim/7", "fen": "https://tymm.meb.gov.tr/ogretim-programlari/fen-bilimleri-dersi/7"}, "7": {"matematik": "https://tymm.meb.gov.tr/ogretim-programlari/ortaokul-matematik-dersi/8", "türkçe": "https://tymm.meb.gov.tr/ogretim-programlari/ortaokul-turkce-dersi/8", "sosyal": "https://tymm.meb.gov.tr/ogretim-programlari/sosyal-bilgiler-dersi/8", "ingilizce": "https://tymm.meb.gov.tr/ogretim-programlari/ingilizce-dersi-temel-egitim/8", "fen": "https://tymm.meb.gov.tr/ogretim-programlari/fen-bilimleri-dersi/8"}, "8": {"matematik": "https://odsgm.meb.gov.tr/www/8-sinif-matematik-unitelendirilmis-ornek-sorular/icerik/677", "türkçe": "https://cdn.eba.gov.tr/yardimcikaynaklar/2026/01/KSDT/turk8meb.pdf", "sosyal": "https://mufredat.meb.gov.tr/Dosyalar/TTKB/Ortaokul/8/%C4%B0nk%C4%B1lap%20Tarihi/c1_TC_inkilap_8.pdf", "ingilizce": "https://odsgm.meb.gov.tr/www/8-sinif-ingilizce-unitelendirilmis-ornek-sorular/icerik/673", "fen": "https://odsgm.meb.gov.tr/www/8-sinif-fen-bilimleri-unitelendirilmis-ornek-sorular/icerik/676"}};
const subjects = {
  matematik:{label:"Matematik",symbol:"∑",color:"#0759b6"},
  "türkçe":{label:"Türkçe",symbol:"Aa",color:"#a7215e"},
  sosyal:{label:"Sosyal Bilgiler",symbol:"◎",color:"#087747"},
  ingilizce:{label:"İngilizce",symbol:"En",color:"#7851b3"},
  fen:{label:"Fen Bilimleri",symbol:"✧",color:"#b04e09"}
};
const checks = {
  5:{
    matematik:["63.218 sayısında 3’ün basamak değeri nedir?",["3.000","300","30"],"3.000","3 binler basamağında olduğu için değeri 3 × 1.000’dir."],
    "türkçe":["“Önce takımları kurduk, sonra maç başladı.” cümlesinde ilk olay nedir?",["Takımların kurulması","Maçın başlaması","Maçın bitmesi"],"Takımların kurulması","“Önce” sözcüğü ilk gerçekleşen olayı gösterir."],
    sosyal:["Bir çocuk hem sınıf temsilcisi hem takım kaptanı olabilir mi?",["Evet, farklı gruplarda farklı rolleri vardır","Hayır, herkes tek rol üstlenir","Yalnızca aynı gruptaysa"],"Evet, farklı gruplarda farklı rolleri vardır","Her toplumsal grubun kendi rolleri ve sorumlulukları olabilir."],
    ingilizce:["Which sentence describes a place at school?",["We read books in the library.","My dog is brown.","It is raining outside."],"We read books in the library.","Library, okul yaşamı bağlamında kullanılan bir yer adıdır."],
    fen:["Ay’ı görmemizi sağlayan ışık nereden gelir?",["Ay’ın yansıttığı Güneş ışığından","Ay’ın ürettiği ışıktan","Yıldızlardan gelen ısıdan"],"Ay’ın yansıttığı Güneş ışığından","Ay, üzerine düşen Güneş ışığını yansıtır."]
  },
  6:{
    matematik:["12 ve 18’in en küçük ortak katı hangisidir?",["36","30","72"],"36","36 iki sayıya da kalansız bölünür ve bu özelliğe sahip en küçük pozitif sayıdır."],
    "türkçe":["“Kulak kabartmak” hangi anlamda kullanılır?",["Bir şeyi dikkatle dinlemek","Çok yüksek ses çıkarmak","Bir konuda acele etmek"],"Bir şeyi dikkatle dinlemek","Cümlede birini veya bir şeyi dikkatle dinleme anlatılır."],
    sosyal:["Dayanışma çalışmasını hazırlarken en uygun adım hangisidir?",["İşleri paylaşmak","Herkesin aynı işi tekrarlaması","Farklı görüşleri dışlamak"],"İşleri paylaşmak","Görev paylaşımı ortak amaca katkı sağlar."],
    ingilizce:["Our science club ___ every Tuesday.",["meets","meet","meeting"],"meets","“Our science club” tekil özne. Geniş zamanda fiil -s alır."],
    fen:["Ay tutulmasında ortada hangi gök cismi bulunur?",["Dünya","Ay","Güneş"],"Dünya","Dünya Güneş ile Ay arasına girer; gölgesi Ay’ın üzerine düşer."]
  },
  7:{
    matematik:["−3/4 ile −1/2’den hangisi daha küçüktür?",["−3/4","−1/2","Eşittirler"],"−3/4","−1/2 = −2/4. Sayı doğrusunda −3/4 daha soldadır."],
    "türkçe":["“Her gün kısa sürelerle okumak düzenli bir alışkanlık geliştirmeyi kolaylaştırır.” cümlesinin ana düşüncesi hangisi?",["Düzenli kısa okumalar alışkanlığı destekler","Okumak her zaman uzun sürmelidir","Yalnızca uzun kitaplar okunmalıdır"],"Düzenli kısa okumalar alışkanlığı destekler","Cümle okuma alışkanlığının nasıl gelişebileceğine ilişkin bir yargı bildiriyor."],
    sosyal:["Bir tartışmada etkili iletişim için hangisi daha uygundur?",["Karşımdakini dinleyip anladığımı özetlerim","Sözünü keserim","Konuyu kişinin özelliklerine bağlarım"],"Karşımdakini dinleyip anladığımı özetlerim","Dinleme ve açık dönüt, yanlış anlamaları azaltmaya yardımcı olur."],
    ingilizce:["Choose a reason for enjoying group projects.",["Because we learn from each other.","It’s on the table.","At seven o’clock."],"Because we learn from each other.","Because, ardından bir gerekçe geldiğini gösterir."],
    fen:["Bir hava durumu uydusu hangi amaçla kullanılabilir?",["Bulut hareketlerini izlemek","Dünya’nın dönüşünü durdurmak","Ay’ın evrelerini değiştirmek"],"Bulut hareketlerini izlemek","Uydular Dünya’nın atmosferine ilişkin gözlem yapabilir."]
  },
  8:{
    matematik:["24 ve 36’nın en büyük ortak böleni kaçtır?",["12","6","72"],"12","24 = 2³ × 3; 36 = 2² × 3². Ortak asal kuvvetlerin küçüklerini çarpınca 12 bulunur."],
    "türkçe":["“Sıcak bir gülümsemeyle karşıladı.” cümlesinde sıcak hangi anlamda?",["Mecaz","Terim","Ölçülebilir ısı"],"Mecaz","Sözcük burada fiziksel sıcaklığı değil, içten bir tavrı anlatır."],
    sosyal:["Mustafa Kemal’in yaşamını kronolojik incelemek için neyi sıralarsın?",["Olayları gerçekleşme tarihlerine göre","Şehirleri büyüklüğüne göre","Kişileri isim sırasına göre"],"Olayları gerçekleşme tarihlerine göre","Kronoloji, olayları zaman sırasına koyar."],
    ingilizce:["Which option politely declines an invitation?",["I’d love to, but I have another plan.","Yes, I’d love to.","See you there!"],"I’d love to, but I have another plan.","‘But I have another plan’ ifadesi davetin kabul edilemeyeceğini açıklar."],
    fen:["Mevsimlerin oluşumunu hangi iki özellik birlikte açıklar?",["Eksen eğikliği ve Dünya’nın Güneş çevresinde dolanması","Ay’ın evreleri ve gelgit","Dünya’nın boyutu ve Ay’ın yörüngesi"],"Eksen eğikliği ve Dünya’nın Güneş çevresinde dolanması","Eksen eğikliği, yıl boyunca yarım kürelerin ışık alma açısının ve gündüz uzunluğunun değişmesine yol açar."]
  }
};
let studyGrade = String(readLocal("bahce.course.grade","5"));
if (!Object.hasOwn(courseData,studyGrade)) studyGrade="5";
let studySubject = Object.hasOwn(subjects,readLocal("bahce.course.subject","matematik")) ? readLocal("bahce.course.subject","matematik") : "matematik";
let lessonIndex = 0;
let shelf = "";
histories.study = [];
histories.primary = [];histories.home=[];histories.dots=[];histories.pairs=[];histories.picker=[];
function chatChannel() { if(page==="home"||page==="picker")return page;if(!$("dots").hidden)return "dots";if(!$("pairs").hidden)return "pairs";return shelf === "study" || shelf === "primary" ? shelf : current; }
function labelSubject() {
  return studyGrade === "8" && studySubject === "sosyal" ? "T.C. İnkılap Tarihi ve Atatürkçülük" : subjects[studySubject].label;
}
function renderCourse() {
  const topicSet = courseData[studyGrade][studySubject];
  document.querySelectorAll("[data-grade]").forEach((button) => button.setAttribute("aria-pressed",String(button.dataset.grade === studyGrade)));
  $("subjectHeading").textContent = studyGrade + ". sınıf dersleri";
  $("courseGrade").textContent = studyGrade + ". SINIF";
  $("courseTitle").textContent = labelSubject();
  $("courseScheme").textContent = topicSet.length + " konu anlatımı · " + (studyGrade === "8" ? "2026–2027’de uygulanan önceki program" : "Türkiye Yüzyılı Maarif Modeli · 2026–2027");
  $("courseBoard").style.setProperty("--class-color",subjects[studySubject].color);
  $("courseSubjects").replaceChildren(...Object.entries(subjects).map(([id,item]) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "subject-button";
    button.dataset.subject = id;
    button.style.setProperty("--subject-color",item.color);
    button.setAttribute("aria-pressed",String(id === studySubject));
    const symbol = document.createElement("span");
    symbol.className = "subject-icon";
    symbol.setAttribute("aria-hidden","true");
    symbol.textContent = item.symbol;
    const name = document.createElement("span");
    name.textContent = studyGrade === "8" && id === "sosyal" ? "İnkılap Tarihi" : item.label;
    const count = document.createElement("small");
    count.textContent = courseData[studyGrade][id].length;
    button.append(symbol,name,count);
    button.addEventListener("click",() => {
      studySubject = id;
      saveLocal("bahce.course.subject",id);
      $("topicFilter").value = "";
      lessonIndex = 0;
      renderCourse();
    });
    return button;
  }));
  $("courseSource").href = courseSources[studyGrade][studySubject];
  $("courseSource").textContent = studyGrade === "8" && studySubject !== "sosyal" ? "MEB / EBA başlık ve kazanım kaynağı" : "MEB öğretim programını incele";
  renderTopics();
}
const foldTurkish = (text) => text.toLocaleLowerCase("tr").normalize("NFD").replace(/\p{M}/gu,"").replaceAll("ı","i");
function renderTopics() {
  $("bioCourse").hidden=studySubject!=="fen";
  const topics = courseData[studyGrade][studySubject];
  const query = foldTurkish($("topicFilter").value.trim());
  const matches = topics.map((topic,index) => ({topic,index})).filter(({topic}) => foldTurkish(topic.title+" "+topic.note+" "+topic.example).includes(query));
  $("topicEmpty").hidden = Boolean(matches.length);
  $("topicDetails").hidden = !matches.length;
  $("coursePdf").disabled = !matches.length;
  if (matches.length && !matches.some(({index}) => index === lessonIndex)) lessonIndex = matches[0].index;
  $("courseTopics").replaceChildren(...matches.map(({topic,index}) => {
    const button = document.createElement("button");
    button.className = "topic-button";
    button.type = "button";
    button.dataset.lesson = index;
    if (index === lessonIndex) button.setAttribute("aria-current","page");
    const marker = document.createElement("span");
    marker.textContent = String(index+1).padStart(2,"0");
    const label = document.createElement("span");
    label.textContent = readableHeading(topic.title);
    button.append(marker,label);
    button.addEventListener("click",() => {
      lessonIndex = index;
      renderTopics();
      const heading = $("topicTitle");
      heading.tabIndex = -1;
      heading.focus({preventScroll:true});
    });
    return button;
  }));
  if (!matches.length) return;
  const topic = topics[lessonIndex];
  $("topicTitle").textContent = readableHeading(topic.title);
  $("topicNote").textContent = topic.note;
  $("topicExample").textContent = topic.example;
  renderLessonDepth();
  renderFractionLesson();
  renderExercise();
  updateLessonNav();
}
function renderExercise() {
  const target = $("topicExercise");
  target.hidden = lessonIndex !== 0;
  target.replaceChildren();
  if (target.hidden) return;
  const [question,options,correct,explanation] = checks[studyGrade][studySubject];
  const title = document.createElement("h4");
  title.textContent = "Kendini dene";
  const statement = document.createElement("p");
  statement.textContent = question;
  const controls = document.createElement("div");
  controls.className = "exercise-options";
  const feedback = document.createElement("p");
  feedback.setAttribute("role","status");
  feedback.className = "exercise-result";
  const answerKey = "bahce.quiz."+studyGrade+"."+studySubject;
  for (const option of options) {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = option;
    button.addEventListener("click",() => {
      [...controls.children].forEach((item)=>item.classList.remove("good","try-again"));
      const valid = option === correct;
      button.classList.add(valid ? "good" : "try-again");
      feedback.textContent = valid ? explanation : "Konu anlatımına dönüp bir kez daha dene.";
      if (valid) saveLocal(answerKey,true);
    });
    controls.append(button);
  }
  if (readLocal(answerKey,false)) feedback.textContent = "Bu alıştırmayı tamamladın.";
  target.append(title,statement,controls,feedback);
}
function switchShelf(mode) {stopGlow();hush();
  if(demoFrame)finishCoach();clearTimeout(reviewTimer);
  shelf = mode;
  const study = mode === "study";
  const primary = mode === "primary";
  document.body.dataset.shelf = mode;renderDaily();
  $("courseRail").hidden = !study;
  $("courseBoard").hidden = !study;
  $("primaryRail").hidden = !primary;
  $("primaryBoard").hidden = !primary;
  $("gamesRail").hidden = study || primary;
  $("gamesBoard").hidden = study || primary;
  $("showPrimary").setAttribute("aria-pressed",String(primary));
  $("showPlanner").setAttribute("aria-pressed",String(!study && !primary && current === "planner"));
  $("showStudy").setAttribute("aria-pressed",String(study));
  $("showGames").setAttribute("aria-pressed",String(!study && !primary && current !== "planner"));
  if (study) {
    renderCourse();
    $("chatOpening").textContent = "Seçtiğin konuyla ilgili soru sor veya yeni bir örnek iste.";
    $("messages").replaceChildren();
    for (const row of histories.study) drawMessage(row.text,row.who);
  } else if (primary) {
    renderWriting();
    $("chatOpening").textContent = "Yazıya başlarken bir örnek veya ipucu isteyebilirsin.";
    $("messages").replaceChildren();
    for (const row of histories.primary) drawMessage(row.text,row.who);
  } else {
    $("chatOpening").textContent = worlds[current].hello;
    $("messages").replaceChildren();
    for (const row of histories[current]) drawMessage(row.text,row.who);
  }
}
function courseContext() {
  const lesson = courseData[studyGrade][studySubject][lessonIndex];
  return JSON.stringify({bölüm:"Dersler",sınıf:studyGrade+". sınıf",ders:labelSubject(),konu:lesson.title,kısaAnlatım:lesson.note,örnek:lesson.example,resmîKaynak:courseSources[studyGrade][studySubject]});
}
function verifyPlaceValue(question) {
  const match = question.match(/(?:^|\s)(\d{1,3}(?:\.\d{3})+|\d{2,9})\s+sayısın(?:daki|da)\s+(\d)(?=[’'\s])/i);
  if (!match || !/(basamak|değer)/i.test(question)) return null;
  const numeral = match[1].replaceAll(".","");
  const digit = match[2];
  const index = numeral.indexOf(digit);
  if (index < 0 || index !== numeral.lastIndexOf(digit) || numeral.length > 9) return null;
  const names = ["birler","onlar","yüzler","binler","on binler","yüz binler","milyonlar","on milyonlar","yüz milyonlar"];
  const power = numeral.length-1-index;
  const place = names[power];
  const factor = new Intl.NumberFormat("tr-TR").format(10**power);
  const amount = new Intl.NumberFormat("tr-TR").format(Number(digit)*10**power);
  return {place,amount,fact:digit+" rakamı "+place+" basamağındadır. Basamak değeri "+digit+" × "+factor+" = "+amount+"."};
}
function checkedPlaceReply(answer,verified) {
  const places = [...answer.toLocaleLowerCase("tr").matchAll(/\b((?:(?:on|yüz) )?(?:milyonlar|binler)|yüzler|onlar|birler)\b/gu)];
  if (!places.length || places.some(([,place])=>place!==verified.place) || !answer.replaceAll(".","").includes(verified.amount.replaceAll(".",""))) return verified.fact;
  return answer.trim();
}
for (const button of document.querySelectorAll("[data-grade]")) button.addEventListener("click",() => {
  studyGrade = button.dataset.grade;
  saveLocal("bahce.course.grade",studyGrade);
  $("topicFilter").value = "";
  lessonIndex = 0;
  renderCourse();
});
$("topicFilter").addEventListener("input",renderTopics);




$("coursePdf").addEventListener("click",() => {
  const topic = courseData[studyGrade][studySubject][lessonIndex];
  const page = document.createElement("canvas");
  page.width=1050; page.height=1485;
  const ctx=page.getContext("2d");
  ctx.fillStyle="#fff";ctx.fillRect(0,0,1050,1485);
  ctx.fillStyle="#ffe489";ctx.fillRect(0,0,1050,190);
  ctx.fillStyle="#17344b";ctx.font="700 22px system-ui";
  ctx.fillText("POFİK / OKUL BAHÇESİ",70,69);
  ctx.font="700 34px system-ui";ctx.fillText(studyGrade+". sınıf · "+labelSubject(),70,135,900);
  function line(text,y,font) {
    ctx.font=font;
    let rest="";
    for (const word of text.split(/\s+/)) {
      const next=rest ? rest+" "+word : word;
      if (rest && ctx.measureText(next).width>905) { ctx.fillText(rest,70,y);y+=43;rest=word; }
      else rest=next;
    }
    if (rest) ctx.fillText(rest,70,y);
    return y+54;
  }
  let y=line(readableHeading(topic.title),265,"700 38px system-ui");
  y=line(topic.note,y+12,"27px system-ui");
  y=line("Örnek ve uygulama",y+22,"700 24px system-ui");
  y=line(topic.example,y,"26px system-ui");
  const detail=activeDepth();
  if (detail) {
    y=line("Konuyu adım adım öğren",y+9,"700 24px system-ui");
    for (const step of detail.steps) y=line(step,y,"22px system-ui");
    y=line("Sık karıştırılan nokta: "+detail.caution,y+4,"22px system-ui");
  }
  if (isFractionLesson()) { for(const item of fractionSteps) y=line(item.short,y+2,"20px system-ui"); }
  y=line("Kendi örneğini yaz",y+24,"700 24px system-ui");
  ctx.strokeStyle="#cbdce7";
  for(let i=0;i<5;i+=1){ctx.beginPath();ctx.moveTo(70,y+i*43);ctx.lineTo(975,y+i*43);ctx.stroke();}
  ctx.fillStyle="#4d6374";ctx.font="17px system-ui";
  ctx.fillText("Kaynak: "+courseSources[studyGrade][studySubject],70,1405,905);
  const url=URL.createObjectURL(pdfFromCanvas(page));
  const link=document.createElement("a");
  link.download="okul-bahcesi-"+studyGrade+"-sinif-konu-"+(lessonIndex+1)+".pdf";
  link.href=url;
  link.click();
  setTimeout(()=>URL.revokeObjectURL(url),10000);
});
const sonataBars=[
 {melody:[[76,1],[79,.5],[77,.5],[76,1],[74,1]],bass:[48,55,60,55]},
 {melody:[[72,1],[76,1],[79,1],[84,1]],bass:[48,55,60,64]},
 {melody:[[83,1],[81,.5],[79,.5],[77,1],[74,1]],bass:[43,50,55,59]},
 {melody:[[76,1.5],[74,.5],[72,2]],bass:[48,55,60,55]},
 {melody:[[79,1],[81,.5],[83,.5],[84,1],[81,1]],bass:[53,60,65,60]},
 {melody:[[79,1],[76,1],[74,.5],[76,.5],[77,1]],bass:[45,52,57,60]},
 {melody:[[81,1],[79,.5],[77,.5],[76,1],[74,1]],bass:[43,50,55,59]},
 {melody:[[72,1],[71,1],[67,2]],bass:[43,50,55,50]},
 {melody:[[69,1],[72,.5],[74,.5],[76,1],[77,1]],bass:[45,52,57,60]},
 {melody:[[76,1],[74,1],[72,1],[69,1]],bass:[45,52,57,60]},
 {melody:[[77,1],[81,.5],[79,.5],[77,1],[74,1]],bass:[50,57,62,65]},
 {melody:[[74,.5],[76,.5],[77,1],[79,2]],bass:[43,50,55,59]},
 {melody:[[76,1],[79,.5],[77,.5],[76,1],[74,1]],bass:[48,55,60,55]},
 {melody:[[72,1],[76,1],[81,.5],[79,.5],[77,1]],bass:[53,60,65,60]},
 {melody:[[76,.5],[77,.5],[79,1],[74,.5],[76,.5],[77,1]],bass:[43,50,55,59]},
 {melody:[[76,1],[74,1],[72,2]],bass:[48,55,60,64]}
];
const beatSeconds=60/116;
let music=null;
function pianoTone(ctx,bus,midi,start,hold,velocity){
  const frequency=440*2**((midi-69)/12);
  const partials=[[1,.79],[2,.15],[3,.045],[5,.015]];
  for(const [harmonic,weight] of partials){
    const oscillator=ctx.createOscillator();
    const envelope=ctx.createGain();
    const tail=Math.max(.15,hold*.3);
    oscillator.frequency.setValueAtTime(frequency*harmonic,start);
    oscillator.type="sine";
    const peak=velocity*weight;
    envelope.gain.setValueAtTime(0.0001,start);
    envelope.gain.exponentialRampToValueAtTime(Math.max(0.0001,peak),start+.012);
    envelope.gain.exponentialRampToValueAtTime(Math.max(0.0001,peak*.35),start+Math.min(.13,hold*.5));
    envelope.gain.exponentialRampToValueAtTime(0.0001,start+hold+tail);
    oscillator.connect(envelope);
    envelope.connect(bus);
    oscillator.start(start);
    oscillator.stop(start+hold+tail+.025);
    oscillator.onended=()=>envelope.disconnect();
  }
}
function updateVolume(){
  if(!music) return;
  const level=Math.min(1,Math.max(0,Number($("musicVolume").value)/100));
  music.bus.gain.setTargetAtTime(level*.7,music.ctx.currentTime,.08);
}
$("musicVolume").value=String(readLocal("bahce.sonata.volume",62));
$("musicVolume").addEventListener("input",()=>{
  saveLocal("bahce.sonata.volume",Number($("musicVolume").value));
  updateVolume();
});
$("soundtrack").addEventListener("click",async()=>{
  const button=$("soundtrack");
  if(button.disabled)return;
  button.disabled=true;
  try{
    if(music){
      const active=music;
      music=null;
      clearInterval(active.timer);
      await active.ctx.close();
      button.textContent="♫ Bahçe Sonatı";
      button.setAttribute("aria-pressed","false");
      return;
    }
    const Context=window.AudioContext||window.webkitAudioContext;
    if(!Context){button.textContent="Müzik açılamadı";return;}
    const ctx=new Context();
    try { await ctx.resume(); } catch(error) { await ctx.close();throw error; }
    const bus=ctx.createGain();
    const compressor=ctx.createDynamicsCompressor();
    compressor.threshold.value=-14;
    bus.connect(compressor);
    compressor.connect(ctx.destination);
    let measure=0,next=ctx.currentTime+.12;
    const schedule=()=>{
      if(next<ctx.currentTime-.15)next=ctx.currentTime+.08;
      while(next<ctx.currentTime+.6){
        const bar=sonataBars[measure%sonataBars.length];
        let offset=0;
        for(const [index,[note,length]] of bar.melody.entries()){
          pianoTone(ctx,bus,note,next+offset*beatSeconds,length*beatSeconds*.78,index===0?.20:.16);
          offset+=length;
        }
        bar.bass.forEach((note,index)=>pianoTone(ctx,bus,note,next+index*beatSeconds,.51*beatSeconds,index===0?.095:.063));
        measure+=1;
        next+=4*beatSeconds;
      }
    };
    bus.gain.value=0;
    music={ctx,bus,timer:setInterval(schedule,230)};
    updateVolume();
    schedule();
    button.textContent="■ Müziği durdur";
    button.setAttribute("aria-pressed","true");
  }catch{
    button.textContent="Müziği tekrar aç";
    button.setAttribute("aria-pressed","false");
    if(music){clearInterval(music.timer);await music.ctx.close().catch(()=>{});music=null;}
  }finally{button.disabled=false;}
});


const detailedLessons={"5/matematik/0": {"steps": ["Bir sayıyı sağdan başlayarak üçlü bölüklere ayır. İlk bölük birler, ikinci bölük binler, üçüncü bölük milyonlar bölüğüdür.", "48.305’i 48 bin ve 305 olarak oku. 8 binler basamağında, 4 on binler basamağındadır. Bu yüzden 8’in değeri 8 × 1.000 = 8.000 olur.", "İşleme karar vermek için soruyu sözcüklerle yeniden kur. 48.305 kitaba 120 kitap eklenirse 48.305 + 120 = 48.425 olur; sağdan yazılan basamakları hizala."], "caution": "Rakamın kendisi 8’dir. O rakamın bulunduğu basamağa göre değeri 8, 80 veya 8.000 olabilir."}, "5/matematik/1": {"steps": ["Payda, bütünün kaç eş parçaya ayrıldığını; pay, bunlardan kaçının seçildiğini söyler.", "Dört parçanın üçünü seçmek 3/4’tür. Eşdeğer kesir elde etmek için payı ve paydayı aynı sayıyla çarp: 3/4 = 75/100.", "Payda 100 olduğunda 75/100 ifadesini %75 veya 0,75 olarak yaz. Dört dilimli pizzanın üç dilimi üç gösterimde de aynı miktardır."], "caution": "Sadece payı değiştirirsen aynı miktarı göstermezsin: 3/4 ve 6/4 eşdeğer değildir."}, "5/türkçe/0": {"steps": ["Kahraman olayın içinde yer alan kişidir. Yer olayın geçtiği mekân, zaman ise olayın ne zaman olduğudur.", "“Cumartesi Ece okul bahçesinde kuralları anlattı, sonra çocuklar oyuna başladı.” cümlesinde Ece kahraman, okul bahçesi yer, cumartesi zamandır.", "Olayları sırala: Kuralları anlatma → Oyuna başlama. Aynı metni iki cümleyle özetlerken bu sırayı koru."], "caution": "Olay, kişinin başından geçen durumdur; “cumartesi” tek başına olay değildir."}, "5/fen/0": {"steps": ["Güneş ışık kaynağıdır. Dünya Güneş’in, Ay Dünya’nın çevresinde dolanır. Dünya’nın kendi eksenindeki dönüşü gece ve gündüzle ilişkilidir.", "Ay’ın Güneş’e bakan yarısı aydınlıktır. Ay dolanırken bu bölümün Dünya’dan görülen kısmı değişir.", "Hipotezini bir lamba ve bir topla sına. Topu lambanın etrafında değil, gözlemcinin etrafında gezdirirken aydınlık bölümün hangi yanını gördüğünü çiz."], "caution": "Ay’ın evreleri Dünya gölgesinden kaynaklanmaz. Dünya’nın gölgesinin Ay’a düşmesi ayrı bir olay olan Ay tutulmasıdır."}, "5/fen/1": {"steps": ["Kuvvet itme veya çekme olarak uygulanabilir. Duran bir cismi hareket ettirebilir, hareketi yavaşlatabilir veya şekli değiştirebilir.", "Kuvveti ölçerken dinamometrenin uygun aralıkta ve sıfır konumunda olmasına bak. Sonucu newton, kısaca N olarak yaz.", "Aynı silgiyi sırasıyla düz masada ve karton üzerinde benzer biçimde hareket ettir. Cismi ve uygulama yönünü sabit tutup yüzeyi değiştir."], "caution": "Sürtünme her zaman istenmeyen bir şey değildir. Yürürken ayağımızın kaymasını önlemeye yardım eder."}, "5/sosyal/0": {"steps": ["Grup, ortak bir amaç veya bağ çevresinde bir araya gelen kişilerden oluşur. Örneğin sınıf, aile ve spor takımı farklı gruplardır.", "Rol, gruptaki konumdur; sorumluluk, o konuma bağlı yapman gereken işlerden biridir. Takım kaptanı bir rol, arkadaşlarını bilgilendirmek bir sorumluluktur.", "Kendi hayatından bir grup seç. O grupta bir hakkını ve bir sorumluluğunu ayrı cümlelerle yaz."], "caution": "Bir gruptaki rolün, başka bir grupta aynı olmak zorunda değildir."}, "5/ingilizce/0": {"steps": ["“School”, “classroom” ve “library” yer adlarıdır. “Teacher” ve “student” okulda karşılaştığın kişileri belirtir.", "Alışkanlık anlatırken “We read in the library” gibi basit bir cümle kur. “We read” her zamanki bir etkinliği bildirebilir.", "Kendi okulundan bir yer seç. “We … in the …” kalıbıyla orada yapılan bir işi söyle: “We play in the school garden.”"], "caution": "İngilizcede “library” kütüphane demektir. Kitap satın alınan dükkân için “bookshop” kullanılır."}, "6/matematik/0": {"steps": ["24’ün çarpanlarını bulmak için çarpım çiftlerini yaz: 1 × 24, 2 × 12, 3 × 8 ve 4 × 6.", "Kat bulmak için sayıyı 1, 2, 3 gibi doğal sayılarla çarp. 6’nın pozitif katları 6, 12, 18, 24 diye sürer.", "İki listede ortak olan ilk değeri bul. 6 ve 8’in pozitif ortak katlarının en küçüğü 24’tür."], "caution": "Bir sayının çarpanları sonlu sayıdadır. Pozitif bir doğal sayının pozitif katları sonsuza kadar devam eder."}, "6/matematik/1": {"steps": ["Kesirlerin toplamında parçalar aynı büyüklükte olmalı. 3/4’ü sekizde birimler üzerinden düşün: her çeyrek iki sekizliktir.", "Paydayı eşitle: 3/4 = 6/8. Sonra 6/8 + 1/8 = 7/8.", "Ondalık sayılarda aynı mantık basamak birimleriyle işler. 0,7 + 0,08 = 0,70 + 0,08 = 0,78."], "caution": "Kesirleri toplarken paydaları toplama. 1/4 + 1/4 sonucu 2/4’tür, 2/8 değildir."}, "6/türkçe/0": {"steps": ["Deyimin anlamını metinde yaptığı işe bakarak çöz. “Kulak kabartmak” bir sesi dikkatle dinlemeyi anlatır.", "“Damlaya damlaya göl olur” atasözü, birikimin küçük adımlarla büyüyebileceğine dair genel bir düşünce verir.", "Önce “gözüne girmek” deyimiyle bir cümle yaz. Sonra o deyimi kullanmadan aynı anlamı veren bir cümle kur."], "caution": "Her kalıplaşmış söz atasözü değildir. Deyimler genellikle belirli bir durumu anlatır; atasözleri genel bir yargı kurar."}, "6/fen/0": {"steps": ["Güneş, Dünya ve Ay’ı üç ayrı cisimle temsil et. Işığı yalnızca Güneş modeli versin.", "Güneş tutulması için Ay modelini ışık ile Dünya arasına koy. Ay tutulması için Dünya modelini ışık ile Ay arasına koy.", "Işığın nerede kesildiğine bak: Birincide Ay’ın gölgesi Dünya’ya, ikincide Dünya’nın gölgesi Ay’a düşer."], "caution": "Her yeni ayda Güneş tutulması ya da her dolunayda Ay tutulması olmaz; yörüngelerin eğikliği nedeniyle her zaman tam hizalanmazlar."}, "6/sosyal/0": {"steps": ["Dayanışma, bir ihtiyacı ortak katkıyla karşılamaktır. Önce grubun gerçek ihtiyacını konuşmak gerekir.", "Örneğin sonbaharda okulun ortak kullanım kitaplığı düzensizse görevleri ayır: sınıflandırma, onarım, yerleştirme ve kayıt.", "Katılım için herkesin aynı beceriye sahip olmasını bekleme. Farklı görevler tanımla ve yardım isteyen kişiye uygun seçenek sun."], "caution": "İş birliği, herkesin aynı işi yapması demek değildir. Önemli olan katkıların ortak amaçta birleşmesidir."}, "6/ingilizce/0": {"steps": ["“Our science club” cümlenin öznesidir. Kulüp tek bir grup olarak anlatıldığı için geniş zamanda “meets” kullanılır.", "“Every Tuesday” her salı demektir. Bu ifade etkinliğin bir kerelik değil, düzenli olduğunu gösterir.", "Bir soru sor: “When does your club meet?” Cevapla: “It meets on Tuesdays.”"], "caution": "“Does” kullanılan soruda ana fiil yalın kalır: “Does it meet?” Doğrusu “Does it meets?” değildir."}, "7/matematik/0": {"steps": ["Paydası sıfır olmayan a/b biçimindeki sayılar rasyoneldir. −3/4 gibi negatif sayıları sıralarken sayı doğrusunu kullan.", "−1/2’yi −2/4 olarak yaz. −3/4 ile −2/4 aynı büyüklükte parçalara bölünmüştür; −3/4 daha soldadır.", "Sıralamayı −3/4 < −1/2 < 0 biçiminde yaz. Şimdi 1/4’ü sayı doğrusuna ekleyerek sıralamayı genişlet."], "caution": "Mutlak değeri büyük olmak negatif bir sayının daha büyük olduğu anlamına gelmez. Sıfırdan daha sola gitmek sayıyı küçültür."}, "7/matematik/2": {"steps": ["2x + 3 = 11 denkleminde iki taraftan da 3 çıkar. Sonra iki tarafı 2’ye böl: x = 4.", "3x − 2 < 7 eşitsizliğinde önce 2 ekle, sonra 3’e böl: x < 3. Pozitif sayıyla böldüğümüz için işaret değişmez.", "−2x < 6 eşitsizliğinde iki tarafı −2’ye bölünce yönü değiştir: x > −3. x = 0 ile bir denetim yap."], "caution": "Eşitsizlik işaretini her bölmede çevirme. İşaret yalnızca negatif sayı ile çarparken veya bölerken yön değiştirir."}, "7/türkçe/0": {"steps": ["Konu, metnin ne hakkında olduğunu; ana düşünce, yazarın bu konuya ilişkin temel yargısını gösterir.", "“Her gün on dakika kitap okudum. Başta kısa sürdü ama zamanla okumayı daha kolay sürdürdüm.” metninin konusu okuma alışkanlığıdır.", "Ana düşünceyi cümleye dönüştür: “Kısa ama düzenli okumalar, okuma alışkanlığını sürdürmeyi kolaylaştırır.” Bunu destekleyen ayrıntıyı seç."], "caution": "Başlık veya sık geçen sözcük her zaman ana düşünce değildir. Ana düşünce tamamlanmış bir yargı bildirir."}, "7/fen/0": {"steps": ["Gök cisimlerinden gelen ışık veya başka elektromanyetik dalgalar teleskopla toplanır. Yalnızca büyütme değil, toplanan ışık miktarı da önemlidir.", "Yapay uydu, belirli görevler için yörüngeye yerleştirilen araçtır. Dünya gözlemi, iletişim ve konum belirleme farklı kullanım alanlarıdır.", "Bir okul etkinliği için uzay aracı seç: bulut hareketleri için gözlem uydusu, uzak bir yıldızı incelemek için teleskop. Gerekçeni yaz."], "caution": "Her teleskop bir uydu değildir. Teleskop yerde de uzayda da çalışabilir."}, "7/sosyal/0": {"steps": ["Bir tartışmada önce karşı tarafın görüşünü kesmeden dinle. Ona anladığını göstermek için görüşünü kendi sözlerinle kısaca özetle.", "“Seni doğru anladıysam, bahçenin gürültü nedeniyle öğle arasında kullanılamadığını söylüyorsun” bir doğrulama cümlesidir.", "Kendi görüşünü gözlenebilir bir gerekçeyle ekle. Ortak çözüm önerisini kişiye değil, tartışılan soruna yönelt."], "caution": "Bir fikre katılmamak, fikri söyleyen kişiye saygısızlık etmeyi gerektirmez."}, "7/ingilizce/0": {"steps": ["“Enjoy” sonrasında etkinliği “group projects” gibi isimle veya “working together” gibi -ing biçimiyle söyleyebilirsin.", "Bir gerekçeyi “because” ile ekle: “I enjoy working together because we share ideas.”", "Bir arkadaşına “Why do you enjoy science?” diye sor. Cevabında bir neden ve kısa bir örnek vermesini iste."], "caution": "“Because” gerekçe bildirir. “But” ise iki düşünce arasında karşıtlık kurar."}, "8/matematik/0": {"steps": ["24 ve 36’yı asal çarpanlarına ayır: 24 = 2³ × 3 ve 36 = 2² × 3².", "EBOB için ortak asal çarpanların küçük üslerini kullan: 2² × 3 = 12. EKOK için büyük üsleri kullan: 2³ × 3² = 72.", "24 kırmızı ve 36 mavi boncuktan özdeş paketler hazırlayacaksan en çok 12 paket yapabilirsin. Her pakette 2 kırmızı, 3 mavi boncuk olur."], "caution": "Eşit büyüklükte gruplara ayırmada ortak bölen, düzenli aralıklarla tekrar eden olayların aynı anda oluşmasında ortak kat kullanılır."}, "8/matematik/2": {"steps": ["Bir tam karenin karekökü tam sayıdır: √36 = 6. Bir sayıyı tam kare çarpana ayırmak kökü sadeleştirebilir.", "72 = 36 × 2 olduğundan √72 = √36 × √2 = 6√2. Yaklaşık büyüklüğü görmek için 64 < 72 < 81 eşitsizliğini kullan.", "Bu nedenle √72, 8 ile 9 arasındadır. 6√2’yi karesini alarak kontrol et: 36 × 2 = 72."], "caution": "√(36 + 36) ifadesi √36 + √36 değildir. Karekök toplamanın üzerine dağıtılmaz."}, "8/türkçe/0": {"steps": ["Sözcüğün anlamını belirlemek için önce cümlede işaret ettiği varlığı veya durumu bul.", "“Soğuk su” ifadesinde sıcaklık ölçülebilir, yani gerçek anlam vardır. “Soğuk bir ses” ifadesinde sesin ilgisiz veya mesafeli oluşu anlatılır.", "“Açı” matematik dersinde iki ışının oluşturduğu açıklık anlamıyla terimdir. “Başka bir açıdan bak” ifadesinde ise bakış açısı anlamı kazanır."], "caution": "Bir sözcük sözlükte tek anlamlıymış gibi değerlendirilemez. Sorudaki cümle anlamı belirler."}, "8/fen/0": {"steps": ["Dünya’nın dönme ekseni, yörünge düzlemine dik doğrultuya göre yaklaşık 23,5° eğiktir. Dünya Güneş etrafında dolanırken eksenin yönü yaklaşık olarak korunur.", "Bir yarım küre Güneş’e dönükken Güneş ışınları o yarım küreye daha dik gelir ve gündüz süresi uzar. Böylece o yarım kürede yaz yaşanır.", "Günlük “bugün yağmurlu” gözlemi hava olayıdır. Bir bölgede onlarca yıldır gözlenen yağış ve sıcaklık özellikleri iklimi tanımlamaya yardımcı olur."], "caution": "Mevsimler Dünya’nın Güneş’e yaklaşıp uzaklaşmasıyla açıklanmaz. Yarım küreler aynı anda zıt mevsimler yaşayabilir."}, "8/fen/2": {"steps": ["Katı basıncında kuvvetin büyüklüğü ve temas alanı birlikte önemlidir. Aynı ağırlık daha küçük yüzeye etki ederse birim alana düşen kuvvet artar.", "50 N kuvvet 0,01 m² alana dik uygulanırsa basınç 50 / 0,01 = 5.000 Pa olur.", "Durgun bir sıvıda derinlik arttıkça basınç artar. Aynı derinlikte sıvının yoğunluğu arttığında basınç da artar."], "caution": "Sıvı basıncını yalnızca kabın genişliğine bakarak karşılaştırma. Aynı sıvı için derinliği göz önünde tut."}, "8/sosyal/0": {"steps": ["Bir kişiyi tanımak için yaşadığı dönemin koşullarına, çevresine ve eğitimine bak. Biyografide olayları gerçekleşme sırasına koy.", "Mustafa Kemal Selanik’te doğdu. Eğitim yolculuğunda Selanik ve Manastır’daki okullar, ardından İstanbul’daki askerî eğitim önemli duraklardır.", "Zaman çizgisine “çocukluk”, “askerî eğitim” ve “meslek yaşamı” başlıklarını yerleştir. Her durak için bir şehir ve bir olay ekle."], "caution": "Bir olayın önce gelmesi, sonrakinin tek nedeni olduğunu göstermez. Tarihsel bağlamı kaynaklarla incele."}, "8/ingilizce/0": {"steps": ["Davet için “Would you like to …?” veya “Do you want to …?” kullanabilirsin. “Would you like to join us?” nazik bir davettir.", "Kabul: “Sure, I’d love to.” Kibar ret: “I’m sorry, I can’t. I have a piano lesson.”", "Davetin zamanını ya da yerini sor: “What time does it start?” Ardından bir teşekkür ve kısa cevap yaz."], "caution": "“I’d love to, but …” ifadesinde olumlu başlangıca rağmen “but” sonrasındaki gerekçe, davetin reddedildiğini gösterebilir."}, "5/matematik/4": {"steps": ["Çevre için şeklin dış sınırındaki bütün kenar uzunluklarını topla. Dikdörtgende karşılıklı kenarlar eşittir.", "Alanı hesaplarken aynı büyüklükte birim karelerle kaplanan bölgeyi sayarız. 3 satırda beşer kare varsa 3 × 5 = 15 birim kare vardır.", "Bir dikdörtgenin iki kenarı 3 cm ve 5 cm ise çevresi 2 × (3 + 5) = 16 cm; alanı 3 × 5 = 15 cm² olur."], "caution": "Çevre ve alanın sayı değerleri birbirine yakın olabilir, ama ölçtükleri şey ve birimleri farklıdır."}, "5/türkçe/2": {"steps": ["Önce metinde duyguyu doğrudan söyleyen sözcükleri ara: mutlu, kaygılı veya şaşkın gibi.", "Duygu söylenmiyorsa kişinin sözlerini, davranışını ve olayın bağlamını birlikte incele.", "“Deniz sahne arkasında derin nefes alıp konuşma kartlarını tekrar okudu.” cümlesinde heyecan olasıdır. “Tekrar okudu” ayrıntısı çıkarımı destekler."], "caution": "Tek davranış her zaman tek bir duyguya karşılık gelmez. Metnin tamamı çıkarımı değiştirebilir."}, "5/fen/3": {"steps": ["Bir el fenerini kartona doğrultarak ışığın bir cisim tarafından kesildiği durumu gözle.", "Saydam, yarı saydam ve opak maddeleri aynı ışık kaynağı karşısında karşılaştır. Opak madde ışığı geçirmez.", "Gölgenin boyunu incelemek için ışık kaynağını, perdeyi ve cismin duruşunu sabit tutup yalnızca cismin ışığa uzaklığını değiştir."], "caution": "Gölge cismin kendisi değildir. Işığın ulaşamadığı veya daha az ulaştığı bölgedir."}, "5/ingilizce/4": {"steps": ["“Next to” yanında, “opposite” karşısında, “between” arasında demektir.", "“Where is the bakery?” sorusuyla konum iste. “It is opposite the park.” cevabıyla bir referans noktası ver.", "Üç yerden oluşan bir harita çiz. Bir yeri diğer ikisinin arasına koy ve “The library is between the school and the park” diye tarif et."], "caution": "“Between” kullanırken iki referans yeri bağlamak için çoğunlukla “and” kullan."}, "6/matematik/4": {"steps": ["Temel kural: paralelkenarın alanı taban × o tabana dik yüksekliktir.", "Bir paralelkenarın ucundaki üçgeni kesip öteki uca taşıdığını düşün. Alan değişmeden tabanı ve yüksekliği aynı bir dikdörtgen elde edilir.", "Taban 8 cm, yükseklik 5 cm ise alan 40 cm² olur. Aynı taban ve yüksekliğe sahip üçgen bunun yarısı, 20 cm²’dir."], "caution": "Yükseklik seçilen tabana dik olmalıdır. Eğik kenarın uzunluğunu yükseklik yerine kullanma."}, "6/fen/4": {"steps": ["Yoğunluğun tanımı kütle ÷ hacimdir. Aynı ölçü birimleriyle karşılaştırma yap.", "60 g kütle ve 20 cm³ hacim için 60 ÷ 20 = 3 g/cm³ bul. 30 g ve 10 cm³ de aynı yoğunluğu verir.", "Daha büyük cisim daha ağır olabilir, ancak yoğunluğu belirlemek için cismin kapladığı hacmi de bilmelisin."], "caution": "Kütleyi hacimle karıştırma: kütle gramla, hacim cm³ gibi küp birimlerle ölçülür."}, "6/ingilizce/4": {"steps": ["Yol tarifinde “go straight”, “turn left” ve “turn right” gibi kısa emir cümleleri kullan.", "Bir referans noktası ekle: “Turn left at the bakery” fırının olduğu yerde sola dön demektir.", "Bir okul ve bir park çiz. Okuldan çıkan arkadaşına iki adımlı bir yol tarifi ver."], "caution": "“At the bakery” hareketin yapıldığı noktayı, “next to the bakery” ise bir yerin konumunu anlatabilir."}, "7/matematik/3": {"steps": ["Bir doğruya göre yansıma, noktayı doğrunun karşı yanına ve doğruya aynı uzaklığa taşır.", "(2, 3) noktasını y eksenine göre yansıtırken x işareti değişir, y aynı kalır. Yeni nokta (−2, 3)’tür.", "Kâğıdı y ekseni gibi dik bir çizgiden katladığını düşün. Nokta ile görüntüsünü birleştiren doğru parçası ekseni dik keser."], "caution": "y eksenine göre yansımada x, x eksenine göre yansımada y koordinatının işareti değişir."}, "7/türkçe/4": {"steps": ["Özet, bir metnin temel düşüncesini ve en önemli gerekçelerini daha kısa biçimde sunar.", "Önce her paragraftaki bir anahtar cümleyi seç. Sonra aynı fikri tekrarlayan veya yalnızca örnek veren ayrıntıları ayır.", "Seçtiğin bilgileri kendi sözcüklerinle iki cümlede birleştir. Son metni okuyup özgün düşünceyi değiştirmediğini kontrol et."], "caution": "Özet yazarken metinde bulunmayan yeni bir görüş veya kişisel yorum ekleme."}, "7/fen/1": {"steps": ["Fizikte iş, kuvvet ile yer değiştirme ilişkisine bağlıdır. Kuvvetin hareket yönündeki bileşeni varsa mekanik iş yapılabilir.", "Kitabı yerden kaldırdığında kuvvet ve yer değiştirme yukarı yönlüdür. Kitabın çekim potansiyel enerjisi artar.", "Hareket eden iki eş kütleli cisimden sürati büyük olanın kinetik enerjisi daha büyüktür. Bu sonucu aynı koşuldaki cisimleri karşılaştırmak için kullan."], "caution": "Bir çantayı hareketsiz tutmak yorucu olabilir. Çanta yer değiştirmediği sürece o kuvvet çanta üzerinde mekanik iş yapmaz."}, "8/matematik/7": {"steps": ["Bir eşitsizlik, birden çok sayının sağlayabileceği karşılaştırmayı gösterir. Önce bilinmeyeni yalnız bırakmayı hedefle.", "−3x ≥ 9 eşitsizliğinde iki tarafı −3’e böl. Negatif sayıya böldüğün için yönü değiştir: x ≤ −3.", "Kontrol et: x = −4 için −3 × (−4) = 12 ve 12 ≥ 9 doğrudur. x = −2 için sonuç 6’dır ve koşul sağlanmaz."], "caution": "Pozitif sayıya bölmek işaretin yönünü değiştirmez. Negatif sayıya çarpma ve bölmede yön değişir."}, "8/türkçe/5": {"steps": ["Fiilimsi fiilden türemesine rağmen cümlede isim, sıfat veya zarf görevinde bulunabilir.", "“Yüzmek keyifli” cümlesinde “yüzmek” isim; “yüzen çocuk” ifadesinde “yüzen” sıfat; “koşarak geldi” cümlesinde “koşarak” zarf görevi yapar.", "Yeni bir örnekte önce sözcüğün fiil kökünü bul. Ardından bir varlığı mı nitelediğine, bir işi mi adlandırdığına veya eylemin nasıl gerçekleştiğini mi söylediğine bak."], "caution": "Her fiil köklü sözcük fiilimsi değildir. Çekimli fiil yüklem olarak zaman ve kişi bildirebilir."}, "8/fen/4": {"steps": ["Basit makine kuvvetin büyüklüğünü veya yönünü değiştirebilir. İdeal bir sistemde alınan işten fazlası elde edilmez.", "Aynı yükü daha uzun bir rampadan yukarı itmek daha küçük kuvvet gerektirebilir. Yol uzadığı için ideal iş aynı kalır.", "Basit bir kaldıraç modeli çiz. Destek, yük ve kuvvetin yerini işaretle. Uygulama noktasını destekten uzaklaştırmanın etkisini düşün."], "caution": "Gerçek düzenekte sürtünme kayıpları olur. Bu yüzden ideal model ile gerçek ölçümler arasında fark olabilir."}, "8/ingilizce/2": {"steps": ["Bir tarifi düzenlemek için “first”, “then”, “next” ve “finally” sıralama sözcüklerini kullan.", "Emir cümlesi fiilin yalın biçimiyle başlar: “Wash the apples.” Özne genellikle yazılmaz.", "Üç adım yaz: “First, wash the fruit. Then, cut it into small pieces. Finally, put it in a bowl.”"], "caution": "Sıralama sözcükleri malzemeyi değil, işlemin ne zaman yapılacağını gösterir."}, "5/matematik/2": {"steps": ["Önce eşitliğin iki tarafını ayrı hesapla. 6 + 4 ile 2 × 5 eşittir çünkü her ikisi de 10 eder.", "Parantez varsa önce parantez içini tamamla. Sonra çarpma ve bölmeyi; ardından toplama ve çıkarmayı soldan sağa yap.", "Örüntüde ardışık iki adımı karşılaştır. 5, 8, 11, 14 dizisi her adımda 3 artar. Bu yüzden sonraki terim 17’dir."], "caution": "6 + 4 × 2 ifadesinde 6 + 4 ile başlama; önce 4 × 2."}, "5/matematik/3": {"steps": ["Bir nokta konumu, doğru iki yönde uzanan bir çizgiyi gösterir. Doğru parçasının iki ucu, ışının bir başlangıç noktası vardır.", "İki ışın ortak bir noktadan çıktığında açı oluşur. 90°’den küçük açı dar, 90°’lik açı dik, 90° ile 180° arasındaki açı geniştir.", "Bir üçgen çiz; köşelerini A, B ve C diye adlandır. AB, BC ve CA doğru parçaları üçgenin kenarlarıdır. Ardından bir dik açıyı işaretle."], "caution": "Çizgiyi kâğıdın kenarında bitirmek çizimin temsil ettiği doğruyu doğru parçasına dönüştürmez."}, "5/matematik/5": {"steps": ["Ölçülebilir ya da sayılabilir bir soru sor. Örneğin “Sınıfımızdaki öğrenciler okula nasıl geliyor?”", "Her öğrencinin bir yanıtını çeteleye işle. Yürüyerek gelen 12, servisle gelen 8 ve bisikletle gelen 4 kişi varsa toplam 24 kişi vardır.", "Sütun grafiğinde yatay eksene ulaşım türlerini, dikey eksene kişi sayısını yerleştir. En yüksek sütunun hangi gruba ait olduğunu açıklarken sayı ver."], "caution": "Grafiğin başlığı ve ölçeği olmadan sütunları okumak zorlaşır. Bir öğrenciyi iki kez sayma."}, "5/matematik/6": {"steps": ["Olasılık hakkında konuşmadan önce bütün sonuçları listele. Renkler aynı biçim ve büyüklükte toplarla temsil edilsin.", "Dört mavi ve bir sarı top varsa toplam beş top vardır. Mavi için dört, sarı için bir uygun sonuç bulunur.", "Torba örneğini değiştir: bir sarı daha ekle. Mavinin hâlâ daha olası olup olmadığını top sayılarıyla açıkla."], "caution": "Daha olası, kesin demek değildir. Az sayıdaki sarı top da ilk çekişte gelebilir."}, "5/türkçe/1": {"steps": ["Bir biyografiyi okurken kişi, yer, yıl ve olayları not et. Anlatıcı kişinin kendisiyse metin otobiyografi olabilir.", "Atatürk’ün yaşamıyla ilgili okuduğun bir metinde çocukluk, eğitim ve kamu görevleri gibi durakları zaman çizgisine yerleştir.", "Her durak için metinden bir cümle seç. Elindeki iki tarih arasında kaç yıl geçtiğini hesaplayıp sırayı denetle."], "caution": "Yazının bütün cümleleri olgu olmak zorunda değildir. Yazarın kişisel değerlendirmesini bir tarih bilgisiyle karıştırma."}, "5/türkçe/3": {"steps": ["Önce anlatının hangi geleneği konu aldığını belirle. Ardından kimlerin, nerede ve nasıl katıldığını gösteren örnekleri bul.", "“Bayram günü aile büyüklerini ziyaret ettik; ev sahibi bize tatlı ikram etti.” cümlesinde ziyaret ve ikram ayrı ayrıntılardır.", "Bir geleneği üç cümleyle anlat. İlk cümle konuyu, sonraki iki cümle örnekleri içersin. Benzer bir geleneğin başka yerde değişebileceğini düşün."], "caution": "Bir ailenin uygulamasını bütün ailelerin aynı biçimde sürdürdüğü bir kural gibi yazma."}, "5/türkçe/4": {"steps": ["Karşındakinin sözünü tamamlamasını bekle. Anlamadığın ayrıntıyı açık bir soruyla netleştir.", "“Seni doğru anladıysam oyun sırasının değişmesini istiyorsun.” cümlesi, duyduğun düşünceyi kendi sözlerinle doğrulamaktır.", "İki arkadaşın aynı topu kullanmak istediği bir konuşma yaz. Sırayı paylaşan bir çözüm ve bunun gerekçesini ekle."], "caution": "Aynı fikirde olmamak saygısızlık değildir. Kişiyi değil öneriyi tartış."}, "5/türkçe/5": {"steps": ["Başlık konuyu tanıtır; ana düşünce metnin vermek istediği temel mesajdır.", "Bilgilendirici bir metnin ilk cümlesi uyku alışkanlıklarından söz ediyorsa sonraki örneklerin bu başlığı nasıl desteklediğini bul.", "Bir metnin düzenini şema olarak göster: tanım → örnek → sonuç. Metinde bulunan iki anahtar sözcüğü neden seçtiğini açıkla."], "caution": "Metindeki her ayrıntı ana düşünce değildir. Ana düşünce, ayrıntıların ortak yönünü kapsar."}, "5/fen/2": {"steps": ["Hücre, canlıların temel yapı birimidir. Bazı canlılar tek hücrelidir; çok hücrelilerde hücreler farklı görevler üstlenebilir.", "Benzer görevli hücreler dokuyu, farklı dokular bir organı oluşturabilir. Kalpte kas dokusu ve başka dokular birlikte bulunur.", "Hücre → doku → organ → sistem → organizma sırasını bir örnekle çiz. Kas hücresi ve kas dokusunu doğru basamağa yerleştir."], "caution": "Bir organda yalnızca bir doku türü bulunması gerekmez. Tek hücreli canlılarda doku ve organ düzeni yoktur."}, "5/fen/4": {"steps": ["Katıda tanecikler yer değiştirmeden titreşebilir. Sıvıda birbirleri üzerinden hareket ederler. Gazda daha geniş alana yayılırlar.", "Erime ve donma katı ile sıvı arasındaki geçişlerdir. Buharlaşmada sıvının yüzeyindeki bazı tanecikler gaz hâline geçer.", "Soğuk bardağın dışında su damlacığı görürsen kaynağını düşün. Havadaki su buharı soğuk yüzeyde yoğunlaşabilir."], "caution": "Buharlaşma yalnızca kaynama sırasında gerçekleşmez. Bir sıvının yüzeyinden kaynamadan da buharlaşma olabilir."}, "5/fen/5": {"steps": ["Kapalı devrede pilin iki ucu arasında elemanlar üzerinden kesintisiz bir yol bulunur. Devre sembolleri bu bağlantıları çizerek anlatır.", "Anahtar açık olursa yol kesilir. Aynı pil ve ampulle anahtarı açıp kapatmanın etkisini bir şemada göster.", "Bir devre çiziminde ampul bağlantılarından biri yoksa önce eksik yolu tamamla. Sonra akım yolunu parmağınla takip et."], "caution": "Pil ve ampulün aynı resimde olması yeterli değildir. İki bağlantının da uygun şekilde kurulması gerekir."}, "5/fen/6": {"steps": ["Atık oluşturmamak, bir malzemeyi yeniden kullanmak ve geri dönüşüme göndermek üç farklı adımdır.", "Bir kavanozu kap olarak kullanmak yeniden kullanımdır. Camın işlenip yeni malzemeye dönüşmesi geri dönüşümdür.", "Sınıfında bir hafta oluşan kâğıt atığını say. Kâğıdın iki yüzünü kullanmak gibi bir azaltma yolu seç ve sonraki haftayla kıyasla."], "caution": "Her atık aynı kutuya atılmaz. Yerel toplama işaretlerini kontrol etmek gerekir."}, "5/sosyal/1": {"steps": ["Göreceli konum bir yerin çevresindeki başka yerlere göre konumudur. “Parkın doğusunda” gibi ifadeler bunun örneğidir.", "Haritanın yön işaretinden kuzeyi bul. Lejanttaki simgelerin hangi yapıları gösterdiğini oku.", "Ev, okul ve park için küçük bir kroki çiz. Okulun yerini iki farklı referans kullanarak tarif et."], "caution": "“Sağ” bakış yönüne göre değişebilir. Haritada yön göstergesi varsa “doğu” gibi yönleri kullan."}, "5/sosyal/2": {"steps": ["Tarihî bir nesneyi incelerken bulunduğu yer ve yaklaşık tarihin bilinmesi anlamını değiştirir.", "Örneğin bir tahıl kalıntısı, geçmişte o yerde tahıl kullanıldığını düşündürür. Tek başına tahılın nasıl hazırlandığını kanıtlamaz.", "Bir eski nesne seç. “Doğrudan görüyorum” ve “Buradan çıkarıyorum” başlıkları altında iki ayrı cümle yaz."], "caution": "Bir tahmin, kanıtla desteklenmedikçe kesin tarih bilgisi sayılmaz."}, "5/sosyal/3": {"steps": ["Haklar, kişinin eğitim gibi imkânlardan yararlanmasını ve görüşünü ifade etmesini destekler. Sorumluluklar birlikte yaşarken gözeteceğimiz işlerdir.", "Sınıfta oy kullanmak bir katılım örneğidir. Başkası konuşurken dinlemek, onun görüşünü ifade etmesine alan açar.", "Bir sınıf kararı için önce önerileri yaz. Sonra herkesin aynı kurallarla oy verebileceği bir yöntem belirle."], "caution": "Çoğunluğun kararı, azınlıkta kalan kişilerin haklarını yok saymayı haklı çıkarmaz."}, "5/sosyal/4": {"steps": ["Gelir elde edilen para, gider harcanan paradır. Bütçede ikisini bir listeyle karşılaştır.", "120 TL’nin 75 TL’sini ihtiyaçlarına ayırırsan geriye 45 TL kalır. Biriktireceğin miktarı bu kalandan seçebilirsin.", "Kitap, atıştırmalık ve tasarruf için üç kalemli bir plan yap. Gider ve tasarruf toplamının gelirini aşmadığını denetle."], "caution": "Her istek zorunlu ihtiyaç değildir. Öncelik kişiye ve duruma göre değişebilir."}, "5/sosyal/5": {"steps": ["Bir haberin ilk kaynağını, yazarını ve tarihini bul. Başlık ile haberin bütün içeriğini karşılaştır.", "Eski bir görsel yeni bir olayın fotoğrafı gibi paylaşılabilir. Görselin bağlamını ve yakın tarihli başka kaynakları kontrol et.", "Bir haber için üç soru yaz: Kim yayımladı? Ne zaman yayımladı? İddiasını neyle destekledi?"], "caution": "Çok sayıda beğeni, bir bilginin doğruluğuna kanıt değildir."}, "5/ingilizce/1": {"steps": ["“Notebook”, “desk” ve “pencil” sınıf eşyalarını adlandırır. “Open” ve “close” eylem bildirir.", "Kısa yönergeyi fiille başlat: “Open your notebook.” Daha nazik bir söyleyiş için “please” ekle.", "Bir arkadaşına üç yönerge ver: “Stand up, please”; “Close the door, please”; “Write your name.” Her birini hareketle göster."], "caution": "“Your notebook” senin defterindir. Yönergede “you” sözcüğünü ayrıca yazman gerekmez."}, "5/ingilizce/2": {"steps": ["Kendini tanıtırken “I am” veya “My name is” kalıplarını kullan. Sevdiğin bir şeyi “I like …” ile söyle.", "“I like drawing.” resim yapmayı sevdiğini anlatır. “I don’t like running.” olumsuz bir tercihtir.", "Bir tanışma kartı yaz: bir cümleyle kendini, iki cümleyle sevdiğin ve sevmediğin etkinlikleri anlat."], "caution": "“I” öznesi her zaman büyük harfle yazılır. “I don’t like” ifadesinde “don’t” olumsuzluğu sağlar."}, "5/ingilizce/3": {"steps": ["“My”, “your”, “his” ve “her” iyelik bildirir. Bir kişiyi “This is my …” kalıbıyla tanıtabilirsin.", "“This is my aunt. Her name is Ada.” cümlelerinde “my” konuşana, “her” tanıtılan kişiye bağlanır.", "Kurgusal bir aile ağacından iki kişi seç. Her biri için “This is …” ve “His/Her name is …” cümlelerini tamamla."], "caution": "“He” özne, “his” iyelik sözcüğüdür. “His name is …” ifadesinde “he” kullanılmaz."}, "5/ingilizce/5": {"steps": ["Ülke için “country”, dil için “language” sözcüğünü kullan. Konum veya yaşadığın yer için “I live in …” kalıbı işe yarar.", "“I live in Türkiye. I speak Turkish.” cümlelerinde Türkiye ülke, Turkish dildir.", "Hayalî bir öğrenci kartı hazırla. Yaşadığı ülkeyi ve konuştuğu dili iki cümleyle yaz."], "caution": "Bir ülkede birden çok dil konuşulabilir. Ülke ve dili otomatik olarak aynı bilgi sayma."}, "5/ingilizce/6": {"steps": ["“River”, “forest” ve “sea” yaşam alanlarını anlatan sözcüklerdir. “Live near” yakında yaşamak anlamına gelir.", "“Frogs live near water.” cümlesi bir yaşam alanıyla hayvanı ilişkilendirir. “Fish live in water.” başka bir örnektir.", "Bir hayvan kartı çiz. “It lives …” ve “It can …” kalıplarıyla iki bilgi ekle."], "caution": "Tekil “it” ile geniş zamanda “lives”, çoğul “they” ile “live” kullanılır."}, "5/ingilizce/7": {"steps": ["“Moon”, “Earth” ve “planet” gökyüzüyle ilgili temel sözcüklerdir. “Smaller than” iki şeyi boyut bakımından karşılaştırır.", "“The Moon is smaller than Earth.” cümlesinde “than”, ikinci karşılaştırılanı tanıtır.", "“The Sun is larger than Earth.” cümlesini oku. Sonra “Earth is larger than the Moon” sırasını bir çizimle göster."], "caution": "“Large” tek başına “büyük” demektir. İki şeyi karşılaştırırken “larger than” kullan."}, "6/matematik/2": {"steps": ["Bir harf bilinen ya da değişebilen bir sayıyı temsil edebilir. 3x ifadesi 3 ile x’in çarpımıdır.", "2a + 5a = 7a, çünkü her iki terim de aynı türden a’ya sahiptir. 2a + 5 ifadesinde terimler birleştirilemez.", "Bir bilet x TL, iki bilet ve 8 TL yol ücreti 2x + 8 TL olur. x = 25 ise toplam 58 TL’dir."], "caution": "3x, “3 + x” değildir. 3x + 2 henüz denklem değildir; eşittir işareti yoktur."}, "6/matematik/3": {"steps": ["Paralel iki doğruyu kesen çizgiye kesen denir. Kesenin oluşturduğu açılarda konum ilişkilerini incele.", "Bir doğru üzerindeki komşu doğrusal açıların toplamı 180°’dir. Biri 65° ise diğerini 180 − 65 ile bul.", "Bir dikdörtgen çiz ve bütün açıların 90° olduğunu işaretle. Paralelkenarda ise karşılıklı kenarlar paralel olsa da her açı dik olmak zorunda değildir."], "caution": "Şekil çizimine bakarak ölçüyü tahmin etmek yerine açı ilişkisinden hareket et."}, "6/matematik/5": {"steps": ["Verileri küçükten büyüğe dizerek aralıklarını gör. Aritmetik ortalama için toplamı değer sayısına böl.", "4 + 5 + 9 = 18 ve veri sayısı 3 olduğu için ortalama 6’dır. Verilerden hiçbirinin 6 olması gerekmez.", "9 yerine 21 koyarsan ortalama (4 + 5 + 21) ÷ 3 = 10 olur. Tek bir büyük değerin ortalamayı nasıl değiştirdiğini açıkla."], "caution": "Ortalama en sık görülen değer değildir. Uç değerler ortalamayı etkiler."}, "6/matematik/6": {"steps": ["Deneme sayısını ve ilgilendiğin olayın kaç kez gerçekleştiğini ayrı tut. Göreli sıklık, bu iki sayının bölümüdür.", "Bir para 20 kez atıldığında 9 kez yazı geldiyse göreli sıklık 9/20 = 0,45’tir.", "Bir 20 atış daha yapıldığını ve 13 kez yazı geldiğini düşün. İki grubu birleştirince 22/40 = 0,55 bulunur."], "caution": "Deneysel sonuç teorik ihtimale her zaman birebir eşit olmaz; denemeler arasında değişebilir."}, "6/türkçe/1": {"steps": ["Bir tarihsel metinde gerçekleşen olaylarla anlatıcının onlara ilişkin duygusunu ayrı ayrı işaretle.", "“Kongre temmuzda başladı.” olgusal bir iddia bildirir. “Bu karar çok cesurdu.” anlatıcının değerlendirmesidir.", "Bir metinden kişi, yer ve zamanı çıkar. Ardından anlatıcının neyi önemli bulduğunu bir alıntı ayrıntısıyla gerekçelendir."], "caution": "Bir yorumun metinde yer alması onun tarihsel gerçek olarak kanıtlandığı anlamına gelmez."}, "6/türkçe/2": {"steps": ["Birinci kişi anlatıcı, başından geçenleri “ben” diliyle anlatabilir. Üçüncü kişide kahramanlar “o” ve adlarıyla anlatılır.", "“Geziye ilk ben geldim.” ve “Ece geziye ilk geldi.” aynı olayı farklı anlatıcılarla aktarır.", "Bir olay seç. Önce olayı yaşayan, sonra olayı uzaktan gören birinin bakışından yaz. İki anlatıcının bilebildiği ayrıntılar farklı olabilir."], "caution": "Anlatıcı ile yazar her zaman aynı kişi değildir; özellikle kurguda ayrı düşünülür."}, "6/türkçe/3": {"steps": ["Önce düşünceni bir cümleyle söyle. Ardından nedenini somut bir durumla bağla.", "“Oyun alanına gölgelik eklenmeli; öğle saatlerinde orası çok güneş alıyor.” cümlesinde ilk bölüm öneri, ikinci bölüm gerekçedir.", "Karşı görüşü “Şunu söylüyorsun…” diye doğru aktar. Sonra ortak bir çözüm önermeyi dene."], "caution": "Bir fikri çok kez söylemek, o fikre yeni bir kanıt eklemek değildir."}, "6/türkçe/4": {"steps": ["Açıklayıcı metinde kavramın tanımını, sürecin adımlarını ve kullanılan kanıtı ayır.", "“Bu araç enerjiyi depolar” tanımlayıcıdır. Bir tablo kapasiteyi karşılaştırarak anlatımı destekleyebilir.", "Bir araç seç; çözdüğü sorunu, nasıl çalıştığını ve hangi durumda yararlı olduğunu üç cümleyle anlat."], "caution": "Grafik veya görseldeki başlığı ve birimi okumadan metne sonuç ekleme."}, "6/türkçe/5": {"steps": ["Metinde kişi hakkında geçen sıfatları bul. Sonra bunları hangi davranışın desteklediğine bak.", "“Ada sorumluydu” yargısını “Görev çizelgesini düzenledi ve eksikleri bildirdi” olayı destekleyebilir.", "Bir paragrafta kişinin iki davranışını seç. Davranışlardan çıkardığın bir özelliği “Çünkü…” ile gerekçelendir."], "caution": "Bir kişinin tek bir davranışı bütün kişiliği hakkında kesin bir karar vermeye yetmeyebilir."}, "6/fen/1": {"steps": ["Bir doğrultudaki kuvvetleri yönleriyle birlikte yaz. Aynı yönlü kuvvetleri topla, karşı yönlüleri çıkar.", "Sağa 8 N ve sola 3 N kuvvet etkirse bileşke 5 N sağadır. Kuvvetler eşit ve karşı yönlü olsaydı bileşke sıfır olurdu.", "Sürat için yolu zamana böl. 45 m’yi 9 s’de alan cismin ortalama sürati 5 m/s’dir."], "caution": "Bileşkenin sıfır olması cismin mutlaka durduğu anlamına gelmez. Hareket hâlindeyse süratini ve yönünü koruyabilir."}, "6/fen/2": {"steps": ["Üreme, canlıların nesillerini sürdürmesiyle ilgilidir; tek bir bireyin büyümesiyle aynı süreç değildir.", "Sinir sistemi çevreden gelen uyarıları algılama ve tepkileri düzenlemede görev alır. İç salgı bezleri hormonlar aracılığıyla birçok işlevi düzenler.", "Bir ses duyduğunda “uyarı → algılama → tepki” zincirini bir şemayla göster. Bir büyüme olayıyla bu hızlı tepkiyi karşılaştır."], "caution": "Vücudun düzenlenmesi tek bir organ veya tek bir sistemin işi değildir."}, "6/fen/3": {"steps": ["Yüzeye dik çizgi normale karşılık gelir. Gelen ve yansıyan ışınların açıları bu çizgiyle ölçülür.", "Gelme açısı 30° ise yansıma açısı da 30°’dir. Düzgün yüzey düzenli, pürüzlü yüzey dağınık yansımaya neden olabilir.", "Beyaz ışık altında kırmızı cisim kırmızıyı daha çok yansıtır. Aynı cismi sadece yeşil ışık altında düşün; görünümü değişebilir."], "caution": "Gelme açısını yüzeyle ölçersen 60° bulursun. Bu, normalden ölçülen 30° ile aynı gösterim değildir."}, "6/fen/5": {"steps": ["İletkenler elektrik akımına daha kolay yol sağlar. Yalıtkanlar normal koşullarda akımı çok daha zor geçirir.", "Aynı metalden iki telin kesiti eşitse uzun telin elektriksel direnci daha büyüktür. Uzunluk eşitse daha kalın telin direnci daha küçüktür.", "Bir karşılaştırma planında uzunluğu değiştir, metal türünü ve kalınlığı sabit tut. Sonucu “hangi değişkeni değiştirdim?” sorusuyla yaz."], "caution": "Direnç ile iletkenlik aynı kavram değildir. Ağ elektriğiyle deney yapma; sınıf etkinliğinde yalnızca uygun düşük gerilimli eğitim devresi kullanılır."}, "6/fen/6": {"steps": ["Bir canlıya etki eden unsurlar arasında su, sıcaklık, besin ve başka canlılar vardır. Bunlardan biri değiştiğinde ilişkiler de değişebilir.", "Bir gölette su azalınca bazı bitkilerin yaşam alanı daralabilir. Bitkilerle beslenen hayvanlar dolaylı olarak etkilenebilir.", "Bir yaşam alanı seç. Bir çevre değişimi ve bu değişimin iki canlı üzerinde oluşturabileceği olası etkileri oklarla göster."], "caution": "Olası etki ile ölçülmüş etkiyi ayır. Bir ilişkiden emin olmak için gözlem gerekir."}, "6/sosyal/1": {"steps": ["Mutlak konum, bir yerin enlem ve boylamla belirlenen konumudur. Göreceli konum denizlere, ülkelere veya ulaşım yollarına göre açıklanabilir.", "Türkiye’nin çevresindeki denizlere bakmak göreceli konumu anlamaya yardım eder. Bir kentin koordinatına bakmak farklı bir bilgi verir.", "Aynı yer için fiziki ve nüfus haritasını karşılaştır. İlkinde yükseltiyi, diğerinde nüfus dağılımını bul."], "caution": "Haritadaki her renk aynı şeyi anlatmaz; önce lejantı oku."}, "6/sosyal/2": {"steps": ["İlk Türk devletlerini incelerken belgeler, yazıtlar ve buluntular farklı türden bilgiler sunar.", "Anadolu’daki tarihî ticaret yolları üzerinde kervansaraylar bulunabilir. Bu yapılar yolculara ve tüccarlara konaklama desteği sağlayabiliyordu.", "Bir tarihî yapı seç. Ne amaçla kullanılmış olabileceğini yapının özellikleri ve konumuyla ilişkilendir."], "caution": "Farklı yüzyıllarda kurulmuş devletleri aynı dönem içinde varsayma. Tarih çizgisi kullan."}, "6/sosyal/3": {"steps": ["Bir kuruma görüş veya istek iletmek de demokratik katılımdır. İlk adım sorunun hangi birimi ilgilendirdiğini anlamaktır.", "Örneğin mahalle parkındaki bir sorunu anlatırken yerini, sorunun ne olduğunu ve çözüm önerini açık yaz.", "Kurgusal bir dilekçe taslağında giriş, gerekçe ve istek bölümlerini üç ayrı cümle olarak kur."], "caution": "Katılım, başkalarının katılım hakkını engellemeyi içermez. Farklı görüşlere yer aç."}, "6/sosyal/4": {"steps": ["Üretim bir malın veya hizmetin ortaya çıkmasıdır. Dağıtım onun alıcılara ulaştırılması, tüketim ise kullanılmasıdır.", "Buğdayın yetişmesi üretim, unun markete taşınması dağıtım, ekmeğin yenmesi tüketim örneğidir.", "Yaşadığın bölgeden bir ürün seç. Toprak, iklim ya da ulaşım koşullarından birinin zinciri nasıl etkileyebileceğini yaz."], "caution": "Her bölgede aynı kaynaklar ve ulaşım imkânları bulunmaz. Tek bir nedeni her yer için genelleme."}, "6/sosyal/5": {"steps": ["Bir kaynağı değerlendirirken yazarı, kurumu ve yayın tarihini bul. İddianın dayandığı veriye erişilip erişilemediğine bak.", "Bir grafik adını ve yöntemini açıklıyorsa yeniden incelenebilir. Aynı iddiayı bağımsız bir kaynakla karşılaştırmak ek kontrol sağlar.", "İki kısa metin seç. Hangisinin “kanıtını” daha açık gösterdiğini bir gerekçeyle yaz."], "caution": "Daha yeni kaynak otomatik olarak daha güvenilir değildir; tarih kadar yöntem de önemlidir."}, "6/ingilizce/1": {"steps": ["“Can you …?” ve “Could you …?” yardım istemek için kullanılabilir. “Could you” cümlesi daha nazik bir istek tonu verebilir.", "“Could you explain this word, please?” bir açıklama ister. “Could you repeat that?” tekrar isteğidir.", "Öğretmen ve öğrenci arasında iki satırlık konuşma yaz. Önce istek, sonra “Sure, I can help.” gibi kısa bir cevap ekle."], "caution": "“Could you” ifadesinden sonra fiilin yalın biçimi gelir. “Could you explains” yazılmaz."}, "6/ingilizce/2": {"steps": ["“Always”, “usually”, “sometimes” ve “never” sıklığı gösterir. Geniş zamanla günlük alışkanlık anlatabilirsin.", "“I usually walk to school.” cümlesinde sıklık sözcüğü ana fiilden önce gelir. “I am usually early.” cümlesinde “am”den sonra gelir.", "Bir haftalık alışkanlık tablosu yap. Bir alışkanlığı her gün, birini bazen yapıyormuş gibi iki cümle kur."], "caution": "“Every day” zaman ifadesi, “everyday” ise “gündelik” sıfatıdır; aynı yerde kullanılmaz."}, "6/ingilizce/3": {"steps": ["Evdeki görevler için “set the table”, “wash the dishes” ve “tidy the room” gibi ifadeleri öğren.", "“My brother sets the table.” cümlesinde özne tekildir; ana fiil geniş zamanda “sets” olur.", "İki hayalî kişi için birer görev yaz. “Before dinner” ve “after school” ile zamanı ekle."], "caution": "“Does” ile soru sorunca fiil yalın kalır: “Does she wash the dishes?”"}, "6/ingilizce/5": {"steps": ["Kültürel bir geleneği anlatırken yer ve uygulama biçimine dikkat et. “Some people” ifadesi aşırı genellemeden kaçınmaya yardım eder.", "“People celebrate this festival in different ways.” kutlamaların farklı olabildiğini anlatır.", "İki kutlamayı düşün. “Both …” ile bir benzerlik, “but …” ile bir fark yaz."], "caution": "Tüm insanların aynı geleneği aynı biçimde yaşadığını söyleme. “Some” ile kapsamı belirt."}, "6/ingilizce/6": {"steps": ["Çevre sorunu için “pollution”, “waste” ve “plastic” gibi anahtar sözcükler kullan.", "Öneri verirken “should” kullan: “We should use less plastic.” Olumsuz öneri için “shouldn’t” kullanılabilir.", "Bir sorun ve bir çözüm cümlesi yaz. “There is litter in the park. We should clean it up.” örneğini izle."], "caution": "“Should”dan sonra fiilin yalın biçimi gelir; “should to use” yazılmaz."}, "6/ingilizce/7": {"steps": ["“May” ve “might” kesin olmayan bir olasılığı, “will” geleceğe ilişkin daha kesin bir beklentiyi anlatabilir.", "“People may build more space stations.” cümlesi bir ihtimaldir. “Space stations” uzay istasyonlarıdır.", "Gelecekle ilgili iki tahmin kur. Birinde “may”, diğerinde “might” kullan ve tahmininin gerekçesini bir cümle ekle."], "caution": "“May”den sonra ana fiil yalın kalır: “may build”, “may builds” değil."}, "7/matematik/1": {"steps": ["Oran, iki niceliğin bölüm yoluyla karşılaştırılmasıdır. Aynı tür nicelikleri karşılaştırıyorsan önce birimleri eşitle.", "2 m = 200 cm. 200 cm’nin 50 cm’ye oranı 4:1’dir. Sıra ters çevrilirse sonuç 1:4 olur.", "150 km’yi 3 saatte giden aracın birim oranı 50 km/saattir. Bu kez iki farklı tür nicelik karşılaştırıldığı için birim sonuçta kalır."], "caution": "Oranın yönü önemlidir. “A’nın B’ye oranı” ile “B’nin A’ya oranı” genellikle aynı değildir."}, "7/matematik/4": {"steps": ["Dikdörtgenler prizmasının taban alanı ile yüksekliğini çarp. 2 × 3 × 4 boyutlu prizmanın hacmi 24 birim küptür.", "Karşılıklı yüzler eş olduğundan yüzey alanı 2 × (2×3 + 2×4 + 3×4) = 52 birim karedir.", "Aynı prizmanın üstten 2 × 3 ve önden seçtiğin yöne göre 2 × 4 veya 3 × 4 görüntüsünü çiz."], "caution": "Yüzey alanı ve hacim farklı büyüklüklerdir. Birim kare ile birim küp birbirinin yerine kullanılmaz."}, "7/matematik/5": {"steps": ["Daire alanı πr²’dir. Dilim alanı, bu alanın merkez açısı/360° kadarlık bölümüdür.", "Yarıçapı 4 cm olan dairede 90°’lik dilim 16π × 1/4 = 4π cm²’dir.", "Yamuğun alanı, paralel kenarların toplamı × yükseklik ÷ 2 olarak bulunur. 6 ve 10 cm taban, 4 cm yükseklik için 32 cm² çıkar."], "caution": "Dilimde merkez açısı kullanılır. 90° dilim, dairenin yarısı değil dörtte biridir."}, "7/matematik/6": {"steps": ["Kenarortayı çizmek için karşı kenarın orta noktasını bul. Açıortay için açıyı iki eş açıya ayır.", "Yükseklik, köşeden karşı kenara veya uzantısına inen dik doğru parçasıdır. Geniş açılı üçgende üçgenin dışına çıkabilir.", "Çeşitkenar bir üçgende aynı köşeden üçünü de çiz ve uçlarını karşılaştır. Çizgilerin çakışmadığını görebilirsin."], "caution": "Kenarortay karşı kenarı böler; açıortay köşedeki açıyı böler. İkisini aynı tanımla kullanma."}, "7/matematik/7": {"steps": ["Araştırma sorusu ölçülebilir olsun. Örneklemin kimlerden oluştuğunu ve verinin ne zaman toplandığını yaz.", "İki grubun sonuçlarını grafikle karşılaştırırken ortak bir ölçek kullan. Eksen 0’dan başlamazsa görünen farkı sayılarla kontrol et.", "99 ve 102 değerlerini bir kez 0’dan, bir kez 95’ten başlayan eksende çiz. Sayısal fark daima 3’tür."], "caution": "Grafikte büyük görünen fark, ölçekte de büyük olmak zorunda değildir."}, "7/matematik/8": {"steps": ["Önce tüm olası sonuçların listesini yaz. Sonra olayın gerçekleştiği sonuçları işaretle.", "Adil zarda 4’ten büyük sonuçlar 5 ve 6’dır. Uygun sonuç 2, toplam sonuç 6 olduğu için olasılık 1/3’tür.", "Aynı zarda 4’ten büyük olmama olasılığını bul: 4/6 = 2/3. İki tamamlayıcı olayın toplamı 1’dir."], "caution": "Sonuçlar eş olasılıklı değilse yalnızca sonuç sayılarının oranını almak yeterli değildir."}, "7/türkçe/1": {"steps": ["Şiirde imge, sözcüklerin okurun zihninde oluşturduğu çağrışımla ilgilidir. Sözün bağlamını oku.", "“Uzun bir yol önümüzdeydi.” gerçek yol veya bir amaca ulaşmak için geçecek süre anlamında kullanılabilir.", "Bir şiirde seçtiğin sözcüğün karşıt iki yorumunu yaz. Hangisinin dizelerle daha güçlü desteklendiğini belirt."], "caution": "Kendi çağrışımını doğrudan şairin kesin niyeti gibi sunma; metinden dayanak göster."}, "7/türkçe/2": {"steps": ["İddia savunulan düşüncedir. Gerekçe düşüncenin nedenini, kanıt gerekçenin hangi gözleme dayandığını gösterir.", "“Bahçede daha çok kitap okunmalı” iddiadır. Kütüphanenin öğle arasında dolduğu gözlemi bir gerekçeyi destekleyebilir.", "Karşı görüşü kendi sözcüklerinle özetle. Ardından iddia–gerekçe–kanıt sırasıyla kendi yanıtını kur."], "caution": "Birini eleştirmek, savunduğu düşünceyi kanıtlarla değerlendirmekle aynı şey değildir."}, "7/türkçe/3": {"steps": ["Betimleme, bir varlığı görünüş, ses ya da başka duyusal ayrıntılarla okurun zihninde canlandırır.", "“Çininin zemininde üç beyaz çiçek var” gözlenebilir. “Çini çok zarif” değer yargısıdır.", "Bir sanat eserini gözlemle. Önce üç nesnel ayrıntı, ardından bir kişisel yorum yaz."], "caution": "Betimlemede somut ayrıntı, “güzel bir eser” gibi genel bir ifadeden daha belirgindir."}, "7/türkçe/5": {"steps": ["Bir öneri yazısında okuyucuya ne istediğini ilk cümlede bildir. İsteğin hangi ihtiyaca karşılık geldiğini açıkla.", "“Kütüphanenin teneffüste de açık kalmasını rica ediyorum.” talep cümlesidir. Arkasından nedenini ekleyebilirsin.", "Kurgusal bir okul konusunu seç. Uygun hitap, açık istek ve bir gerekçeden oluşan kısa bir dilekçe taslağı yaz."], "caution": "Kişiye saldıran bir ifade başvuruyu güçlendirmez. Sorunu ve çözümü açıkça anlat."}, "7/fen/2": {"steps": ["Sindirim, besinleri vücudun kullanabileceği bileşenlere ayırır. Emilen besinler dolaşım aracılığıyla taşınır.", "Solunum sistemi gaz alışverişine, dolaşım sistemi oksijenin dokulara taşınmasına katkı sağlar.", "Bir lokmanın alınmasından besinlerin hücreye ulaşmasına kadar üç durak çiz. Her durakta ilgili sistemi yaz."], "caution": "Sistemler birbirinden bağımsız çalışmaz. Bir organı yalnızca şemadaki yerinden tanımak, görevini açıklamak değildir."}, "7/fen/3": {"steps": ["Işık iki ortam sınırından geçerken yayılma hızı değişebilir. Yüzeye eğik gelirse doğrultusu da değişebilir.", "Havadan suya eğik giren ışın normale yaklaşır. Bir su bardağındaki pipetin kırık görünmesi bu olaya örnektir.", "İnce kenarlı mercek paralel ışınları uygun koşullarda odağa yöneltebilir. Bir ışın şemasında merceği, ekseni ve odağı işaretle."], "caution": "Işık yüzeye normal doğrultusunda geldiğinde hızı değişebilir ama doğrultusu değişmez."}, "7/fen/4": {"steps": ["Element bir tür atom içerir. Bileşikte elementler belirli bir oranla kimyasal olarak birleşmiştir.", "Su bir bileşiktir. Tuzlu su ise oranı değişebilen bir karışımdır. Karışımdaki maddeler fiziksel yöntemlerle ayrılabilir.", "Kum ve demir tozunu ayırmak için mıknatıs, kum ve suyu ayırmak için süzme öner. Yöntemi bir özelliğe dayandır."], "caution": "Bileşik, içindeki elementlerin gözle ayrılabildiği bir karışım değildir."}, "7/fen/5": {"steps": ["Elektriksel yükün iki işareti vardır. Aynı işaretli yükler birbirini iter, zıt işaretli yükler çeker.", "Sürtünmede elektronlar bir maddeden diğerine geçebilir. Yüksüz bir maddeye yaklaşan yüklü cisim, yüklerin yerel dağılımını değiştirebilir.", "Saça sürtülen balonun yüksüz duvara yaklaşmasını gözlemle. Balonun çekilmesi, duvarın başlangıçta zıt yüklü olduğunu tek başına kanıtlamaz."], "caution": "Yüksüz, hiç yük yok demek değildir. Pozitif ve negatif yükler toplamı dengededir."}, "7/fen/6": {"steps": ["Bir enerji kaynağını değerlendirirken yenilenme, üretim koşulları ve çevre etkilerini ayrı düşün.", "Güneş panelleri ışıkla elektrik üretir. Üretim güneşlenmeye bağlı olduğu için günün saati ve bulutluluk önem taşır.", "Bir okul için güneş ve rüzgâr seçeneklerini karşılaştır. İkisi için bir yarar, bir yer seçimi koşulu yaz."], "caution": "Yenilenebilir olması, kaynağın çevresel etkisinin sıfır olduğu anlamına gelmez."}, "7/sosyal/1": {"steps": ["Bir bölgede su, ulaşım, iş ve doğal koşullar yerleşim tercihini etkileyebilir. Birden fazla neden birlikte çalışabilir.", "Bir kente iş olanakları için taşınmak göçün nedeni, konut talebinin artması olası bir sonucun örneğidir.", "İki bölgenin nüfus haritasını karşılaştır. Haritadan doğrudan görülen farkı ve olası nedenleri ayrı cümlelerle yaz."], "caution": "Nüfus haritası tek başına göçün nedenini kanıtlamaz. Ekonomik veya tarihsel veri gerekebilir."}, "7/sosyal/2": {"steps": ["Osmanlı tarihindeki bir yeniliği incelerken hangi dönemde, hangi ihtiyaçla ve kimin tarafından uygulandığına bak.", "Aynı dönemi anlatan bir resmî belge ile bir hatırat farklı bakışlar sunabilir. Kaynağın amacını belirt.", "Bir yenilik seç. “Önceki durum”, “alınan önlem” ve “gözlenen değişim” başlıklarıyla küçük bir zaman çizgisi hazırla."], "caution": "Sonradan anlatılan bir yorum ile dönemin belgesini aynı tür kaynak olarak değerlendirme."}, "7/sosyal/3": {"steps": ["Kamuoyu bir konuda toplumda oluşan farklı görüşlerin bütününü ifade eder. Tek bir kişi ya da kurumun görüşüyle sınırlı değildir.", "Bir belediye kararı hakkında bir esnafın ve bir öğrencinin beklentileri farklı olabilir. Kararın hangi kurumda alındığını belirle.", "Aynı yerel konuya ilişkin iki haberi karşılaştır. Hangi görüşlere yer verilmiş, hangi görüşler eksik kalmış, not et."], "caution": "Bir ankette küçük veya tek tip örneklem bütün toplumu temsil etmeyebilir."}, "7/sosyal/4": {"steps": ["Teknolojik değişim, bir ürünün üretim yolunu ve çalışanların gereksinim duyduğu becerileri değiştirebilir.", "Bir atölyenin yeni makine kullanması bazı işleri hızlandırabilir; aynı zamanda bakım veya tasarım bilgisi gerektirebilir.", "Satın alacağın kurgusal bir ürünü fiyat, dayanıklılık, ihtiyaca uygunluk ve garanti bakımından değerlendir."], "caution": "Reklamda kullanılan “en iyi” gibi ifadeler, ölçülebilir bir teknik özellik değildir."}, "7/sosyal/5": {"steps": ["İnternette bir iddianın ilk kaynağını bul. Tarih, yazar ve açıklanan yöntem hakkında bilgi topla.", "Bir grafik için eksenlere ve veri kaynağına bak. Bir yorum ile grafiğin doğrudan gösterdiği sonucu ayır.", "İki bağımsız kaynaktan aynı sayıyı ara. Farklı sonuçlar varsa ölçüm yılı veya kapsamına bak."], "caution": "Aynı metni kopyalayan birçok sayfa, birbirinden bağımsız kaynağa karşılık gelmez."}, "7/ingilizce/1": {"steps": ["“First”, “then” ve “finally” bir öğrenme sürecinin adımlarını sıraya koyar.", "“First we take notes. Then we compare our answers.” cümleleri iki etkinliğin sırasını gösterir.", "Kendi çalışma yöntemini üç cümlede açıkla. Bir arkadaşına “What do you do first?” diye sor."], "caution": "“First” işlem sırasını anlatır. “At first” çoğu zaman daha sonra değişen ilk durumu anlatır."}, "7/ingilizce/2": {"steps": ["“Should” öneri, “must” daha güçlü zorunluluk bildirebilir. Bir tavsiyeyi durumla ilişkilendir.", "“You should take short breaks while studying.” çalışırken kısa mola önerir.", "Bir öğrenci yorgun olduğunu söylüyor. “You should …” ile bir öneri ver, ardından “because” ile gerekçeni ekle."], "caution": "“Should” sonrasında yalın fiil kullan: “should rest”, “should rests” değil."}, "7/ingilizce/3": {"steps": ["“If” bir koşul başlatır. Bir görevi paylaşmayı teklif ederken “I can … if you …” kullanabilirsin.", "“I can wash the dishes if you set the table.” cümlesinde iki iş ayrı kişilere verilir.", "Evdeki kurgusal iki görev seç. Önce yardım teklif et, sonra arkadaşının kabul veya ret cevabını yaz."], "caution": "Koşul cümlesindeki “if”, sebep bildiren “because” ile aynı işlevi görmez."}, "7/ingilizce/4": {"steps": ["Etkinlik davetinde “Would you like to …?” kullan. Buluşma noktası için “at”, saat için yine “at” kullanılabilir.", "“Would you like to meet at the museum at two?” hem yeri hem zamanı belirtir.", "Bir davet yaz. Arkadaşın saati değiştirmek istesin ve “Could we meet at three instead?” ile öneri getirsin."], "caution": "Adres veya etkinlik adını söylemek zaman bilgisini otomatik olarak vermez; ikisini de açık yaz."}, "7/ingilizce/5": {"steps": ["“Similar to” benzerliği, “different from” farkı anlatır. Karşılaştırırken aynı özelliğe odaklan.", "“This tradition is similar to ours, but the food is different.” cümlesi hem benzerliği hem ayrımı verir.", "İki festival seç. “Both …” ile ortak yanını, “However …” ile bir farkını yaz."], "caution": "Bir ülkedeki tüm insanlar için “everyone” kullanmadan önce kapsamı düşün."}, "7/ingilizce/6": {"steps": ["Gözlemini bir zaman ifadesiyle yaz: “after several dry weeks” birkaç kurak haftanın ardından demektir.", "“The stream is lower.” derenin seviyesinin daha düşük olduğuna ilişkin gözlemdir. “It may be because …” ise olası açıklamadır.", "Bir ağaçla ilgili bir gözlem ve bir olası neden yaz. “May” kullanarak nedenin kesin olmadığını göster."], "caution": "Gözlem ile açıklamayı ayır: “I saw …” yaptığın gözleme, “I think …” yoruma işaret eder."}, "7/ingilizce/7": {"steps": ["“Might” kesinlik taşımayan tahmin, “will” geleceğe ilişkin daha güçlü beklenti bildirebilir.", "“We might discover more planets around distant stars.” henüz gerçekleşmemiş bir olasılığı anlatır.", "Uzay araştırmalarıyla ilgili iki tahmin yaz. Birini daha az kesin, diğerini daha güçlü bir beklenti olarak ifade et."], "caution": "“Might”tan sonra “discover”, “discovering” veya “discovers” değil, yalın fiildir."}, "8/matematik/1": {"steps": ["Üslü ifadede taban tekrarlanan çarpan, üs tekrar sayısıdır. 2³ = 2 × 2 × 2 = 8.", "Aynı tabanın kuvvetleri çarpılırken üsleri topla: 2³ × 2⁴ = 2⁷. Sıfırdan farklı tabanda 2⁻³ = 1/2³ olur.", "0,00052 sayısını bilimsel gösterimle 5,2 × 10⁻⁴ yaz. Katsayı 1 ile 10 arasındadır; 10 dâhil değildir."], "caution": "(−2)² = 4 iken −2² = −4 olur. Parantez, eksi işaretinin tabana dâhil olup olmadığını belirler."}, "8/matematik/3": {"steps": ["Sütun grafiği kategorileri, çizgi grafiği zamana bağlı değişimi, daire grafiği bütünün paylarını göstermek için kullanılabilir.", "Bir bütündeki %25’lik parça, daire grafiğinde 360° × 0,25 = 90°’dir.", "Yürüyen 12, servis kullanan 8 kişi varsa toplam 20’dir. Yürüyenlerin payı %60 ve merkez açısı 216° olur."], "caution": "Daire grafiğinde her dilimin açısı katılımcı sayısı değildir; önce bütüne oranı bul."}, "8/matematik/4": {"steps": ["Bir deneydeki tüm sonuçlara örnek uzay, ilgilendiğin sonuç kümesine olay denir.", "Adil bir zarda tek sayı olayı {1, 3, 5}’tir. Üç uygun sonuç ve altı eş olasılıklı sonuç olduğundan olasılık 1/2’dir.", "Kapalı torbadaki 5 mavi ve 3 sarı toptan bir çekişte sarı olasılığını 3/8 bul. Mavi olasılığıyla toplamı 1’dir."], "caution": "Kesin olayın olasılığı 1, imkânsız olayın olasılığı 0’dır. Olasılık negatif olamaz."}, "8/matematik/5": {"steps": ["Bir cebirsel ifadeyi sadeleştirirken benzer terimleri birleştir. Çarpma varsa dağıtma özelliğini uygula.", "(x + 3)² = (x + 3)(x + 3) = x² + 3x + 3x + 9 = x² + 6x + 9.", "x² − 9 ifadesini iki kare farkıyla (x − 3)(x + 3) biçiminde çarpanlarına ayır. Çarparak kontrol et."], "caution": "(x + 3)² ifadesinde ortadaki 6x terimi kaybolmaz. Özdeşlik bütün tanımlı değerlerde sağlanır."}, "8/matematik/6": {"steps": ["y = mx + b denkleminde x değiştikçe y, m oranında değişir. x = 0 olduğunda y = b olur.", "y = 2x + 1 için x = 0 → y = 1, x = 2 → y = 5. Bu noktaları işaretleyerek doğruyu çiz.", "(0, 1) ve (2, 5) arasındaki eğim (5 − 1) ÷ (2 − 0) = 2’dir. İşaretin artış yönüne uyduğunu kontrol et."], "caution": "Eğim ile y eksenini kesme değeri aynı şey değildir. Dikey doğrular bu biçimde yazılmaz."}, "8/matematik/8": {"steps": ["Üçgenin iki kenarı toplamı üçüncü kenardan büyük olmalı. 2, 3 ve 5 uzunlukları üçgen oluşturmaz.", "Dik üçgende dik kenarların kareleri toplamı hipotenüsün karesidir. 6² + 8² = 100, hipotenüs 10’dur.", "Hipotenüs 13 ve bir dik kenar 5 ise diğer kenarın karesi 169 − 25 = 144, uzunluğu 12’dir."], "caution": "Pisagor bağıntısı her üçgende kullanılmaz. Hipotenüs, dik açının karşısındaki kenardır."}, "8/matematik/9": {"steps": ["Eş şekillerin karşılıklı kenar ve açıları eşittir. Benzer şekiller aynı biçime sahip olabilir, boyutları farklı olabilir.", "3–4–5 ve 6–8–10 üçgenlerinde karşılıklı kenar oranları 1:2’dir. En küçük kenarı en küçük kenarla eşleştir.", "Benzerlik oranı 2 ise karşılıklı çevreler 2 kat, alanlar 4 kat oranındadır. Birim karelerle nedenini düşün."], "caution": "Benzer şekillerin alan oranı, kenar oranının kendisi değil karesidir."}, "8/matematik/10": {"steps": ["Ötelemede tüm noktalar aynı uzaklık ve yönde hareket eder. Yansıma aynalama yapar.", "(2, −3) noktası x eksenine yansıyınca y işareti değişir ve (2, 3) olur.", "Aynı noktayı 4 birim sağa, 2 birim yukarı ötele. x’e 4, y’ye 2 ekleyince (6, −1) bulunur."], "caution": "Yansımada hangi eksene göre işlem yaptığını kontrol et. Bütün koordinatların işaretini otomatik değiştirme."}, "8/matematik/11": {"steps": ["Prizmanın hacmi taban alanı × yüksekliktir. Açınımda cismin yüzleri düzleme yayılır.", "Tabanı 12 cm² ve yüksekliği 5 cm olan prizmanın hacmi 60 cm³ olur. Bir silindirin tabanı daireseldir.", "Dik silindirin taban yarıçapı 3 cm ve yüksekliği 5 cm ise hacim π × 9 × 5 = 45π cm³’tür."], "caution": "Yüzey alanı hesaplanırken dış yüzler, hacimde cismin kapladığı yer ölçülür."}, "8/türkçe/1": {"steps": ["Neden, bir olayın hangi sebeple gerçekleştiğini açıklar. Amaç, ulaşılmak istenen sonucu; koşul ise gerekli durumu bildirir.", "“Yağmur yağdığı için ıslandım” neden; “Islanmamak için şemsiye aldım” amaç bildirir.", "“Yağmur yağarsa gezi ertelenir” cümlesindeki koşulu belirle. Sebep ve amaç örneklerini “neden?” ve “ne amaçla?” sorularıyla karşılaştır."], "caution": "“İçin” sözcüğü tek başına ilişkinin türünü belirlemez. Cümlenin bütün anlamına bak."}, "8/türkçe/2": {"steps": ["Konu paragrafın ne hakkında olduğunu; ana düşünce o konuda savunulan temel görüşü gösterir.", "“Bazı insanlar kısa yürüyüşlerde bile yeni ayrıntılar keşfediyor.” cümlesi, dikkatli bakmanın önemini anlatan bir paragrafta destekleyici olabilir.", "Paragrafa uygun bir başlık yaz. Ardından “Yazar bu konu hakkında ne söylüyor?” sorusuna tam bir cümleyle cevap ver."], "caution": "Ana düşünceyi çok geniş ya da yalnızca tek örneği kapsayan bir cümleyle verme."}, "8/türkçe/3": {"steps": ["Metin türünü belirlemek için yazılma amacına bak. Öykü olay aktarır; bir makale bir fikri açıklayıp savunabilir.", "Anlatım biçimi, metnin amacını gerçekleştirme yoludur. Olay anlatan bir öykünün içinde betimleyici bir bölüm de olabilir.", "Bir paragrafta kişi ve olay varsa öyküleyici yönünü; bir kavram tanımlanıyorsa açıklayıcı yönünü gösteren cümleleri işaretle."], "caution": "Metin türü ile anlatım biçimi birebir aynı terimler değildir."}, "8/türkçe/4": {"steps": ["Benzetmede bir varlık başka bir varlığa benzetilir. Kişileştirmede insana ait nitelik başka bir varlığa verilir.", "“Bulutlar pamuk gibiydi” benzetme, “Rüzgâr pencereme fısıldadı” kişileştirmedir.", "Bir grafik görürsen başlığı, birimi ve ölçüm zamanını oku. Ardından tabloda doğrudan görülen bir olguyu ve kendi yorumunu ayrı yaz."], "caution": "Her mecaz kişileştirme değildir. İnsana özgü bir özellik verilip verilmediğine bak."}, "8/türkçe/6": {"steps": ["Önce cümlenin yargısını bildiren yüklemi bul. Diğer ögeleri bu yüklemle ilişkilerine göre belirle.", "“Ece bahçede kitap okudu.” cümlesinde “okudu” yüklem, “Ece” özne, “kitap” belirtisiz nesne, “bahçede” yer tamlayıcısıdır.", "“Ece sabah kitabı bahçede okudu.” cümlesinde “sabah” zaman bildirir. “Kitabı” sözcüğünün yüklemle ilişkisini tekrar düşün."], "caution": "Ögeyi anlamlı öbek olarak ele al. Bir sıfatı ya da tamlayanı öbeğin içinden tek başına ayırma."}, "8/türkçe/7": {"steps": ["Yüklemin türüne göre isim ve fiil cümleleri; yerine göre kurallı ve devrik cümleler ayırt edilir.", "“Bahçede çocuklar oynuyor” fiil cümlesidir. “Bugün hava serin” yüklemi isim soylu bir cümledir.", "Çatıyı incelemek için fiil yüklemini bul. “Ece kapıyı açtı” yapanı belirtir; “Kapı açıldı” cümlesi yapanı açıkça vermeyebilir."], "caution": "Uzun bir cümlenin devrik olması gerekmez. Yüklemin konumuna bak; çatı ise fiil yüklemiyle ilgilidir."}, "8/türkçe/8": {"steps": ["Bağlaç olan “de/da” ayrı, bulunma eki “-de/-da” bağlı yazılır. Cümledeki görevi belirle.", "“Ben de geldim” sözüne “ben de” katılma anlamı verir. “Evde bekledim” cümlesinde “evde” yer bildirir.", "Bir liste yazarken eş görevli ögeleri virgülle ayır. Bir soru cümlesini soru işaretiyle bitir ve sözcüklerin büyük harflerini kontrol et."], "caution": "Her “de” ayrı yazılmaz. “Ev de” ile “evde” farklı anlamlar kurabilir."}, "8/türkçe/9": {"steps": ["Cümleyi hem anlam hem dil bilgisi bakımından oku. Yineleme, çelişki veya ögeler arasındaki uyumsuzluğu ara.", "“Konuyu tekrar yeniden anlattı” ifadesinde iki sözcük aynı görevi yapar. Birini çıkardığında anlam korunur.", "Bir cümleyi düzeltirken önce asıl düşünceyi yaz. Düzeltmeden sonra yeni cümlenin aynı mesajı taşıdığını denetle."], "caution": "Kısa cümle otomatik olarak doğru, uzun cümle otomatik olarak bozuk değildir."}, "8/türkçe/10": {"steps": ["Dinlerken her cümleyi yazmak yerine anahtar sözcükleri ve konuşmacının temel düşüncesini not al.", "Konuşurken düşünceni önce açıkla, sonra gerekçe ve örnek ver. Örneğin “Okulda kitap kulübü olmalı, çünkü…”", "Aynı düşünceyi yazıya aktar. Paragrafın cümleleri sıralı mı, bağlaçlar anlamı destekliyor mu, yazımı doğru mu kontrol et."], "caution": "Dinleme özeti ile kişisel yorum ayrı bölümlerde verilirse okuyucu kaynağı ve görüşü ayırt edebilir."}, "8/fen/1": {"steps": ["DNA genetik bilgi taşır; genler DNA’nın işlevsel birimlerinden bazılarıdır. Kromozomlar DNA ve proteinler içerir.", "Basit kalıtım modelinde iki alel bir özelliği etkileyebilir. Heterozigot iki ebeveyn örneğinde her birleşim çizelgede ayrı kutuya yazılır.", "A ve a alellerini düşün. Aa × Aa çaprazlamasında olası genotipler AA, Aa, Aa ve aa’dır. Bunlar olasılık gösterir."], "caution": "Baskın alel “daha sık” veya “daha güçlü” anlamına gelmez. Çevre bazı özelliklerin ortaya çıkışını etkileyebilir."}, "8/fen/3": {"steps": ["Fiziksel değişimde kimlik korunur; kimyasal değişimde yeni maddeler oluşur. Bir olayda hangi ölçümü yapabileceğini düşün.", "Buz eridiğinde su yine sudur. Demirin paslanmasında demir oksit içeren yeni maddeler oluşur.", "Periyodik tablonun elementleri düzenlediğini hatırla. Bir maddeyi tanırken element, bileşik ve karışım ayrımından yararlan."], "caution": "Renk değişimi tek başına her zaman kimyasal tepkime kanıtı değildir. Başka bulguları da değerlendir."}, "8/fen/5": {"steps": ["Fotosentez, ışık enerjisinin organik maddelerde kimyasal enerji olarak depolanmasını sağlar.", "Besin zincirinde üreticilerle başlayan enerji aktarımının her basamağında enerjinin bir bölümü çevreye ısı olarak yayılır.", "Üretici → otçul → etçil zinciri çiz. Ardından ayrıştırıcıların maddelerin döngüsündeki rolünü açıklayan bir ok ekle."], "caution": "Madde döngüye katılır; enerji aynı biçimde döngü yapmaz, ekosistemde aktarılır ve çevreye yayılır."}, "8/fen/6": {"steps": ["Elektrik yükleri birbirini çekebilir veya itebilir. Yük etkileşimi ile enerji dönüşümü farklı kavramlardır.", "Pilli el fenerinde pildeki kimyasal enerji elektrik enerjisine, ampulde ışığa ve ısıya dönüşebilir.", "Bir elektrikli aracın giriş enerjisini ve iki çıkış etkisini yaz. Örneğin küçük bir motorda hareket ve ısı gözlenebilir."], "caution": "Enerji yok olmaz; başka biçimlere dönüşür. Isı çıkması ışık veya hareket oluşmadığı anlamına gelmez."}, "8/sosyal/1": {"steps": ["Mondros Ateşkes Antlaşması sonrasındaki işgaller ve tepkiler, Millî Mücadele’nin hazırlık dönemini anlamaya yardım eder.", "Amasya Genelgesi’ni Erzurum ve Sivas kongrelerinden önce zaman çizelgesine yerleştir. Her belgenin veya toplantının işlevine bak.", "Bir kongre kararının yerel bir ihtiyaca mı yoksa daha geniş bir örgütlenmeye mi karşılık geldiğini metindeki ifadeyle gerekçelendir."], "caution": "Genelge ile kongre aynı şey değildir. Birincisi yayımlanan metin, ikincisi katılımcıların bir araya geldiği toplantıdır."}, "8/sosyal/2": {"steps": ["Cephelerdeki askerî gelişmelerle ateşkes ve barış görüşmelerini ayrı incele.", "Büyük Taarruz savaşın askerî yönüne örnektir. Mudanya bir ateşkes, Lozan ise bir barış antlaşmasıdır.", "Bu üç olayın zaman sırasını çiz. Her biri için hangi soruna karşılık geldiğini bir cümleyle yaz."], "caution": "Ateşkes savaşı durdurmaya, barış antlaşması ise daha geniş koşulları düzenlemeye yöneliktir."}, "8/sosyal/3": {"steps": ["Cumhuriyet, millî egemenlik anlayışıyla ilişkilidir. İnkılapları yönetim, hukuk, eğitim ve toplumsal yaşam alanlarına ayır.", "Öğretim Birliği Kanunu eğitim alanında düzenleme örneğidir. Bir düzenlemenin neyi değiştirdiğini önceki durumla karşılaştır.", "Bir yenilik seç ve “alan”, “getirdiği değişiklik”, “günlük yaşama etkisi” sütunları olan üç maddelik not hazırla."], "caution": "Bir tarihî gelişmeyi yalnızca yıl ezberleyerek açıklamak yeterli değildir. Amacı ve etkisi de önemlidir."}, "8/sosyal/4": {"steps": ["Millî egemenlik, yönetim yetkisinin millete dayanmasıdır. Daha çok siyasi görüşün yönetime katılımı demokratik temsil konusuyla ilişkilidir.", "Terakkiperver Cumhuriyet Fırkası 1924’te, Serbest Cumhuriyet Fırkası 1930’da kuruldu. Bunları çok partili hayata geçiş girişimleri olarak incele.", "İki girişimi tarih ve amaç bakımından karşılaştır. Sonuçlarının aynı zamanda veya aynı koşullarda ortaya çıkmadığını göster."], "caution": "İki partinin kurulması, bu süreçte kalıcı çok partili düzenin hemen yerleştiğini göstermez."}, "8/sosyal/5": {"steps": ["Dış politika konularında tarafların amaçlarını, dönemin güvenlik koşullarını ve anlaşmanın kapsamını ayrı not et.", "1936 Montrö Boğazlar Sözleşmesi, Türk Boğazları’ndan geçiş düzeniyle ilgilidir. Boğazları haritada işaretle.", "Bir dış politika geleneğini incele: olay, taraflar ve sonucu şeklinde üç satırlık bir tablo kur."], "caution": "Her antlaşmanın hükümleri aynı değildir. Adı benzer görünen anlaşmaları kapsamlarına göre ayır."}, "8/sosyal/6": {"steps": ["Atatürk 1938’de vefat etti. Ardından İsmet İnönü cumhurbaşkanı seçildi. İkinci Dünya Savaşı 1939’da başladı.", "Savaşın Türkiye bakımından ekonomik, toplumsal ve dış politika etkilerini ayrı sınıflandır.", "1938, 1939 ve 1945’i zaman çizelgesine yerleştir. Her tarihin hangi gelişmeye ait olduğunu bir cümleyle açıkla."], "caution": "Bir ülkenin doğrudan cepheye girmemesi, savaşın o ülkeye ekonomik ve toplumsal etkisi olmadığı anlamına gelmez."}, "8/ingilizce/1": {"steps": ["“Prefer … to …” ile iki etkinlik arasında tercih söyle. Geniş zamanda sıklık sözcükleri rutini açıklar.", "“I prefer cycling to watching TV.” cümlesinde iki etkinlik aynı dil bilgisi biçiminde kullanılır.", "“How often do you listen to music?” sorusuna “I usually …” ile cevap ver ve bir tercih cümlesi ekle."], "caution": "“Prefer … to …” kalıbındaki “to” karşılaştırmayı kurar; burada “than” kullanılmaz."}, "8/ingilizce/3": {"steps": ["Telefonda önce kendini veya konuşmak istediğin kişiyi belirt. “May I speak to …?” nazik bir istektir.", "Kişi yoksa “Could I leave a message?” diyebilirsin. Mesajda kimin aradığı ve ne istediği açık olsun.", "Üç satırlık bir telefon diyaloğu kur: selam, kişiyi isteme, kısa mesaj bırakma."], "caution": "Telefonda kendini tanıtırken “This is …” yaygındır; yüz yüze tanıtım kalıplarıyla aynı olmak zorunda değildir."}, "8/ingilizce/4": {"steps": ["İnternet kullanım amacını “I use the internet to …” ile ifade et. “To learn” amaç örneğidir.", "“Don’t share your password.” bir uyarıdır. “Check the source first.” olumlu bir güvenli davranış yönergesidir.", "Bir internet alışkanlığı yaz. Sonra “should” veya “shouldn’t” kullanarak bununla ilgili bir öneri ekle."], "caution": "“Online” sözcüğü bağlantıda olmayı anlatır. “On the internet” ifadesi bilgiyi nerede gördüğünü belirtebilir."}, "8/ingilizce/5": {"steps": ["Karşılaştırmada kısa sıfatlarda “safer”, bazı uzun sıfatlarda “more exciting” gibi yapılar kullanılır.", "“Hiking can be more relaxing than rafting.” bir görüş bildirir. “Because …” ile gerekçe eklenebilir.", "İki etkinliği zorluk veya heyecan bakımından karşılaştır. Tercihini kendi gerekçenle bir cümlede açıkla."], "caution": "“More safer” yazılmaz; aynı sıfata iki karşılaştırma işareti ekleme."}, "8/ingilizce/6": {"steps": ["Bir yeri tanıtırken konumunu ve bilinen özelliğini söyle. “It is famous for …” bunun için kullanılabilir.", "Gezi anısı için geçmiş zaman kullan: “We visited the museum last summer.” Zaman ifadesi olayın ne zaman olduğunu gösterir.", "Kurgusal bir gezi kartı yaz. Bir cümlede şehri tanıt, bir cümlede yapılan etkinliği geçmiş zamanla anlat."], "caution": "“Famous for” neden ünlü olduğunu, “famous in” hangi çevrede tanındığını söyleyebilir."}, "8/ingilizce/7": {"steps": ["“Have to” zorunluluğu anlatır. “I have to do the dishes” bulaşık yıkamam gerekiyor demektir.", "Üçüncü tekil kişide “has to” kullan: “She has to feed the cat.”", "Evdeki iki sorumluluğu tabloya yaz. Birini “I have to …”, diğerini “My brother has to …” kalıbıyla söyle."], "caution": "“Don’t have to” zorunlu değil demektir. “Mustn’t” ise yasak veya yapılmaması gereken bir şeyi anlatabilir."}, "8/ingilizce/8": {"steps": ["“Discover” var olanı keşfetmeye, “invent” yeni bir araç veya yöntemin ortaya konmasına karşılık gelir.", "Bir araştırma sürecini “observed”, “tested” ve “recorded” gibi geçmiş zaman fiilleriyle sırala.", "Kurgusal bir ekip için üç aşama yaz: “First, they observed … Then, they tested … Finally, they shared …”"], "caution": "Keşif ile icat aynı eylem değildir; cümlenin nesnesine ve anlamına bak."}, "8/ingilizce/9": {"steps": ["“Flood”, “earthquake” ve “storm” doğa olaylarını adlandırır. “Can cause” olası bir sonucu ifade eder.", "“Heavy rain can cause floods.” şiddetli yağmurun sele yol açabileceğini söyler; her şiddetli yağmurda sel olacağını söylemez.", "Bir olay, olası sonuç ve hazırlık cümlesi yaz. Hazırlık önerisini “We should …” ile ifade et."], "caution": "“Can” ihtimal bildirir. Kesin sonucu anlatmak için güvenilir bir gözlem veya bilgi gerekir."}};
function activeDepth() { return detailedLessons[studyGrade+"/"+studySubject+"/"+lessonIndex] || null; }
function renderLessonDepth() {
  const detail = activeDepth();
  $("lessonSteps").hidden = !detail;
  $("lessonMisconception").hidden = !detail;
  if (!detail) return;
  $("lessonStepsList").replaceChildren(...detail.steps.map((step)=>{
    const item=document.createElement("li");
    item.textContent=step;
    return item;
  }));
  $("lessonMisconceptionText").textContent=detail.caution;
}
const writingContent={
  line:{title:"Çizgi çalışması", intro:"Noktadan başla. Kesik çizgileri parmağın veya farenle izle."},
  letter:{title:"Harf çizme", intro:"Bir harf seç. Solda büyük, sağda küçük harfi izle."},
  word:{title:"Sözcük yazma", intro:"Sözcüğü dinle. Harfleri seç veya kendin yaz."},
  sentence:{title:"Cümle ve paragraf", intro:"Gördüğün bir şeyi anlat. Cümlenin başını ve sonunu kontrol et."}
};
function readStrokes(text) {
  return text.split("|").map((line)=>line.trim().split(/\s+/).map((point)=>point.split(",").map(value=>Number(value)/100)));
}
function scaleTrace(paths,left,top,width,height){
  return paths.map(path=>path.map(([x,y])=>[left+x*width,top+y*height]));
}
const letterShapes=Object.fromEntries(Object.entries({
 A:"13,86 49,16 86,86|28,57 70,57",
 B:"23,86 23,16 52,16 66,20 73,27 75,36 70,44 60,49 24,50|53,50 68,52 77,58 79,67 75,77 65,83 53,86 23,86",
 C:"81,29 70,20 55,16 40,18 27,26 19,39 16,53 19,67 29,80 44,86 61,86 74,80 82,72",
 Ç:"81,29 70,20 55,16 40,18 27,26 19,39 16,53 19,67 29,80 44,86 61,86 74,80 82,72|48,86 44,92 53,94 49,98 42,98",
 D:"22,86 22,16 47,16 62,19 74,28 82,40 84,52 81,65 72,77 61,83 46,86 22,86",
 E:"77,16 23,16 23,86 79,86|24,49 67,49",
 F:"77,16 23,16 23,86|24,49 66,49",
 G:"82,29 71,20 55,16 39,18 26,27 18,41 16,54 21,70 32,81 48,86 62,86 77,80 83,73 83,55 58,55",
 Ğ:"82,29 71,20 55,16 39,18 26,27 18,41 16,54 21,70 32,81 48,86 62,86 77,80 83,73 83,55 58,55|40,3 44,7 51,9 58,7 62,3",
 H:"22,16 22,86|77,16 77,86|23,50 77,50",
 I:"31,16 69,16|50,16 50,86|31,86 69,86",
 İ:"31,20 69,20|50,20 50,86|31,86 69,86|50,6 50,9",
 J:"33,16 77,16 77,67 74,76 66,83 55,87 43,84 35,78 30,68",
 K:"22,16 22,86|79,16 24,55|44,42 81,86",
 L:"23,16 23,86 79,86",
 M:"15,86 15,16 49,63 84,16 84,86",
 N:"21,86 21,16 82,86 82,16",
 O:"50,16 34,19 23,27 15,41 14,56 19,69 27,79 41,86 58,87 73,81 83,70 87,52 84,37 76,26 64,19 50,16",
 Ö:"50,22 34,25 23,32 15,44 14,57 19,70 27,79 41,86 58,87 73,81 83,70 87,53 84,40 76,30 64,25 50,22|38,7 38,10|62,7 62,10",
 P:"22,86 22,16 54,16 67,20 76,29 78,39 72,48 63,53 51,54 23,54",
 R:"22,86 22,16 54,16 67,20 76,29 78,39 72,48 63,53 51,54 23,54|51,54 82,86",
 S:"78,27 67,20 51,16 36,20 26,28 22,38 29,46 41,50 59,54 72,61 79,70 75,79 63,86 46,87 30,83 20,75",
 Ş:"78,27 67,20 51,16 36,20 26,28 22,38 29,46 41,50 59,54 72,61 79,70 75,79 63,86 46,87 30,83 20,75|48,87 44,93 53,94 48,98 42,98",
 T:"16,16 83,16|49,16 49,86",
 U:"22,16 22,64 26,76 37,84 49,87 63,84 74,76 78,64 78,16",
 Ü:"22,22 22,64 26,76 37,84 49,87 63,84 74,76 78,64 78,22|38,7 38,10|61,7 61,10",
 V:"14,16 49,86 85,16",
 Y:"15,16 49,52 84,16|49,52 49,86",
 Z:"21,16 80,16 20,86 81,86"
}).map(([letter,path])=>[letter,readStrokes(path)]));
const lineDefinitions={
 wave:["Dalga","7,55 15,34 23,33 31,49 40,67 49,67 58,49 67,31 77,34 86,53 94,65"],
 step:["Basamak","8,70 24,70 24,54 43,54 43,38 63,38 63,23 83,23 83,13 94,13"],
 arch:["Kemer","8,70 12,51 20,37 28,37 36,51 40,70 45,51 53,37 61,37 69,51 74,70 82,49 89,38 94,54"],
 straight:["Yatay çizgi","8,52 94,52"],
 vertical:["Dik çizgiler","18,19 18,81|39,19 39,81|62,19 62,81|84,19 84,81"],
 up:["Yukarı eğim","8,76 94,20"],
 down:["Aşağı eğim","8,20 94,76"],
 zig:["Zikzak","7,71 21,23 36,71 51,23 66,71 81,23 95,71"],
 hooks:["Kancalar","12,20 12,61 16,72 24,76 30,68|43,20 43,61 47,72 55,76 61,68|74,20 74,61 78,72 86,76 92,68"],
 boxes:["Pencere","12,23 36,23 36,76 12,76 12,23|61,23 85,23 85,76 61,76 61,23"],
 diamonds:["Baklava","11,50 25,20 39,50 25,78 11,50|59,50 73,20 87,50 73,78 59,50"],
 arc:["Geniş yay","7,72 12,56 20,41 32,31 49,27 66,31 79,40 89,54 94,72"],
 dip:["Çukur çizgisi","7,28 13,50 25,66 38,73 50,75 63,73 76,64 88,47 94,27"],
 oval:["Ovalleri dolaş","22,25 34,34 39,50 34,67 22,75 10,67 5,50 10,34 22,25|72,25 84,34 89,50 84,67 72,75 60,67 55,50 60,34 72,25"],
 loops:["İlmek çizgisi","7,70 17,48 25,30 32,35 31,52 24,66 39,67 51,48 58,29 65,35 63,53 56,66 73,66 86,48 93,32"],
 cross:["Çaprazlar","11,24 36,76|36,24 11,76|62,24 87,76|87,24 62,76"],
 hills:["Yükselen tepeler","7,73 19,48 29,73 43,35 57,73 74,22 94,73"],
 spiral:["İçe dönen çizgi","86,67 68,78 43,77 23,64 17,47 24,31 42,22 64,23 79,34 82,47 73,58 58,63 44,61 35,53 35,44 43,37 55,35 65,40 66,49 57,53"]
};
const lineLabels=Object.fromEntries(Object.entries(lineDefinitions).map(([key,value])=>[key,value[0]]));
const lineShapes=Object.fromEntries(Object.entries(lineDefinitions).map(([key,value])=>[key,readStrokes(value[1])]));
const writingWords=["elma","bahçe","çiçek","kedi","köpek","tavşan","balık","kuş","arı","üzüm","kiraz","armut","limon","havuç","ekmek","süt","su","kalem","defter","kitap","okul","çanta","silgi","masa","sandalye","kapı","pencere","ev","oda","ayna","lamba","oyun","top","uçurtma","bisiklet","tren","gemi","bulut","yağmur","güneş","yıldız","ay","göl","orman","deniz","yaprak","tohum","kelebek","pınar","köprü","gölge","karınca","ceviz","papatya"];
const picturePrompts=[
 ["Bahçedeki tavşan","Havuç tutan bir tavşan bahçede duruyor.","Tavşan nerede? Ne bulmuş olabilir?","Örnek: Tavşan bahçede bir havuç buldu. Havuç, büyük bir yaprağın yanında duruyordu.","🐇","🥕","🌿","#d6f3c4"],
 ["Yağmurlu yol","Yeşil bir ağacın önünde sarı şemsiye ve yağmur damlaları var.","Hava nasıl? Şemsiyeyi taşıyan kişi nereye gidiyor olabilir?","Örnek: Sabah yağmur başladı. Ece sarı şemsiyesiyle okula yürüdü.","☂️","💧","🌳","#d9edff"],
 ["Balıkların evi","Mavi suyun içinde iki küçük balık ve su bitkisi görülüyor.","Balıkları ve çevrelerindeki bir ayrıntıyı anlat.","Örnek: İki balık suyun içinde yüzüyordu. Biri yeşil bitkinin arkasına saklandı.","🐟","🐠","🌿","#c8f1f4"],
 ["Güneşli piknik","Yeşil çayırda piknik sepeti ve elmalar bulunuyor.","Resme bakarak önce mekânı, sonra bir olayı yaz.","Örnek: Çayırda piknik örtüsünü serdik. Sepetten iki elma çıkardık.","🧺","🍎","☀️","#fff0a7"],
 ["Uçurtma günü","Renkli bir uçurtma ağaçların üzerinde uçuyor.","Uçurtma nasıl hareket ediyor? Bunun nedeni ne olabilir?","Örnek: Uçurtma ağacın üzerine yükseldi. Rüzgâr esince daha hızlı hareket etti.","🪁","🌳","☁️","#e3e5ff"],
 ["Karda ayak izleri","Karlı bir zeminde bir kardan adam ve küçük bir kuş var.","İlk cümlede gördüğünü söyle. İkinci cümlede olası bir olay yaz.","Örnek: Kuş kardan adamın yakınına kondu. Karda minicik ayak izleri bıraktı.","⛄","🐦","❄️","#e5f2ff"],
 ["Köprüde bisiklet","Küçük bir köprünün yanında bisiklet ve dere var.","Resimdeki bir yeri ve o yerde olan bir şeyi anlat.","Örnek: Bisikletçi dereyi köprüden geçti. Köprünün yanında durup suyu izledi.","🚲","🌉","💧","#dbf2d4"],
 ["Gece gökyüzü","Ay ve yıldızlar altında küçük bir ev görülüyor.","Gökyüzündeki iki ayrıntıyı kendi cümlelerinle yaz.","Örnek: Ay, evin çatısının üzerindeydi. Gökyüzünde küçük yıldızlar görünüyordu.","🌙","⭐","🏡","#e7e2ff"]
];
function drawScene(ctx,index) {
  const scene=picturePrompts[index];
  ctx.fillStyle=scene[7];
  ctx.fillRect(0,0,720,208);
  ctx.fillStyle="rgba(255,255,255,.72)";
  for(const [x,y,r] of [[90,48,24],[124,50,18],[610,53,18],[635,52,24]]){
    ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();
  }
  ctx.fillStyle=index===2?"#70cdd2":index===5?"#fffaff":"#a9d996";
  ctx.beginPath();ctx.ellipse(365,243,430,89,0,0,Math.PI*2);ctx.fill();
  ctx.textAlign="center";ctx.font="67px 'Segoe UI Emoji',sans-serif";
  ctx.fillText(scene[4],332,145);
  ctx.font="44px 'Segoe UI Emoji',sans-serif";
  ctx.fillText(scene[5],432,159);ctx.fillText(scene[6],229,146);
  ctx.fillStyle="#263b4b";ctx.font="700 16px system-ui";ctx.fillText(scene[0],360,195);
}


const smallLetterShapes=Object.fromEntries(Object.entries({
 A:"70,52 63,43 46,41 34,48 28,60 28,73 35,83 47,86 60,81 70,72|71,41 71,86",
 B:"28,16 28,86|29,57 37,47 48,42 61,42 72,49 77,60 76,72 68,81 55,86 43,84 31,75",
 C:"76,49 65,42 49,42 36,49 29,61 30,73 38,82 51,86 64,83 75,75",
 Ç:"76,49 65,42 49,42 36,49 29,61 30,73 38,82 51,86 64,83 75,75|52,86 48,92 57,94 52,98 44,98",
 D:"75,16 75,86|73,56 66,47 54,42 42,42 31,50 26,62 28,75 37,83 50,86 64,81 74,72",
 E:"29,60 75,60 73,51 65,44 54,41 42,44 33,51 28,63 30,74 39,82 52,86 67,84 76,77",
 F:"48,87 48,32 52,22 60,18 70,18|31,45 67,45",
 G:"72,51 65,44 52,41 40,45 31,54 28,67 32,77 42,83 55,85 67,78 73,69|74,41 74,86 69,95 60,99 46,99 34,94",
 Ğ:"72,51 65,44 52,41 40,45 31,54 28,67 32,77 42,83 55,85 67,78 73,69|74,41 74,86 69,95 60,99 46,99 34,94|41,26 47,31 53,33 60,31 64,26",
 H:"28,16 28,86|29,59 41,47 54,42 65,43 72,51 74,62 74,86",
 I:"47,42 47,86",
 İ:"47,42 47,86|47,27 47,30",
 J:"55,42 55,89 51,96 43,99 34,96|55,28 55,31",
 K:"29,16 29,86|74,43 31,67|50,56 77,86",
 L:"47,16 47,86",
 M:"23,42 23,86|24,57 33,47 42,42 50,44 55,51 55,86|56,56 64,46 73,42 81,44 86,52 86,86",
 N:"27,42 27,86|28,57 39,47 52,42 64,43 73,52 75,64 75,86",
 O:"52,42 39,45 31,53 27,64 30,75 39,83 52,86 64,83 73,75 76,64 73,53 65,45 52,42",
 Ö:"52,42 39,45 31,53 27,64 30,75 39,83 52,86 64,83 73,75 76,64 73,53 65,45 52,42|42,28 42,31|61,28 61,31",
 P:"27,42 27,99|28,57 36,47 48,42 61,43 72,51 77,63 75,75 67,83 55,86 42,84 29,74",
 R:"32,42 32,86|33,58 43,47 55,42 66,44",
 S:"73,48 63,43 50,42 39,45 33,51 35,58 45,62 60,66 70,71 70,77 63,83 51,86 38,83 30,78",
 Ş:"73,48 63,43 50,42 39,45 33,51 35,58 45,62 60,66 70,71 70,77 63,83 51,86 38,83 30,78|52,86 47,92 57,94 51,98 43,98",
 T:"44,22 44,73 47,82 54,86 63,83|29,46 68,46",
 U:"27,42 27,70 30,79 39,85 51,86 63,81 74,70|74,42 74,86",
 Ü:"27,42 27,70 30,79 39,85 51,86 63,81 74,70|74,42 74,86|40,28 40,31|61,28 61,31",
 V:"26,42 50,86 75,42",
 Y:"26,42 51,86|76,42 48,92 39,98 30,98",
 Z:"29,42 75,42 29,86 76,86"
}).map(([key,stroke])=>[key,readStrokes(stroke)]));
function namedLetterPaths(){
  return [
    {label:"Büyük "+traceChoice,paths:scaleTrace(letterShapes[traceChoice],105,20,206,272)},
    {label:"Küçük "+traceChoice.toLocaleLowerCase("tr"),paths:scaleTrace(smallLetterShapes[traceChoice],435,20,206,272)}
  ];
}
function eachLetterFeedback() {
  const groups=namedLetterPaths();
  const range=(path,index)=>path.filter(([x])=>index===0?x<390:x>=390);
  return groups.map((group,index)=>{
    const strokes=ink.map(path=>range(path,index));
    const result=compareTrace(group.paths,strokes,19);
    return {label:group.label,grade:result.grade};
  });
}


let writingMode="line";
let traceChoice="wave";
let textChoice=0;
let pictureChoice=0;
let ink=[];
let activeInk=null;
const writingDrafts=readLocal("bahce.writing.v1",{});
const writingCanvas=$("writingCanvas");
function scaledPaths() {
  if (writingMode==="line") return scaleTrace(lineShapes[traceChoice],0,45,780,245);
  return namedLetterPaths().flatMap(entry=>entry.paths);
}
function tracePath(ctx,items) {
  if (!items.length) return;
  ctx.beginPath();
  ctx.moveTo(...items[0]);
  if (items.length===1) ctx.lineTo(items[0][0]+0.1,items[0][1]);
  else for (const point of items.slice(1)) ctx.lineTo(...point);
  ctx.stroke();
}
let glowFrame=0;
const glow=document.createElement("span");glow.className="traceGlow";glow.setAttribute("aria-hidden","true");
function stopGlow(){cancelAnimationFrame(glowFrame);glow.remove()}
function glowTrace(canvas,paths){
 stopGlow();
 if(!paths||matchMedia("(prefers-reduced-motion: reduce)").matches)return;
 const pts=sampledTrail([paths[0]],3).slice(0,41);
 if(pts.length<2)return;
 canvas.parentElement.append(glow);
 const start=performance.now();
 function animate(now){
  const f=(now-start)/1600;
  if(f>=2||!canvas.offsetWidth){stopGlow();return}
  const t=Math.min(1,Math.max(0,((f%1)-.18)/.65)),[x,y]=pts[Math.round(t*(pts.length-1))];
  glow.style.left=x*100/canvas.width+"%";glow.style.top=y*100/canvas.height+"%";glow.style.opacity=String(Math.min(1,(1-f%1)*6));
  glowFrame=requestAnimationFrame(animate);
 }
 glowFrame=requestAnimationFrame(animate);
}
function drawWriting(ctx,includeInk=true) {
  ctx.clearRect(0,0,780,320);
  ctx.fillStyle="#fffdf1";
  ctx.fillRect(0,0,780,320);
  ctx.setLineDash([]);
  ctx.lineWidth=1;
  ctx.strokeStyle="#e1c87d";
  const ruled=writingMode==="letter"?[63,132,254,288]:[78,151,245];
  for(const y of ruled) tracePath(ctx,[[29,y],[750,y]]);
  if(writingMode==="letter"){ctx.setLineDash([3,6]);tracePath(ctx,[[390,40],[390,289]]);ctx.setLineDash([]);}
  ctx.lineWidth=5;
  ctx.strokeStyle="#a38438";
  ctx.setLineDash([5,10]);
  ctx.lineCap="round";
  ctx.lineJoin="round";
  for(const points of scaledPaths()) tracePath(ctx,points);
  ctx.setLineDash([]);
  for(const [x,y] of scaledPaths().map(points=>points[0])){
    ctx.beginPath();ctx.fillStyle="#008b63";ctx.arc(x,y,7,0,Math.PI*2);ctx.fill();
  }
  if(includeInk){
    ctx.strokeStyle="#1266bc";
    ctx.lineWidth=7;
    for(const pieces of ink) tracePath(ctx,pieces);
  }
  if(ctx.canvas===writingCanvas&&includeInk) glowTrace(writingCanvas,ink.length?null:scaledPaths());
}
function tracePoint(event) {
  const bounds=writingCanvas.getBoundingClientRect();
  return [(event.clientX-bounds.left)*780/bounds.width,(event.clientY-bounds.top)*320/bounds.height];
}
writingCanvas.addEventListener("pointerdown",(event)=>{
  if (activeInk || (event.pointerType==="mouse" && event.button!==0)) return;
  event.preventDefault();
  writingCanvas.setPointerCapture(event.pointerId);
  activeInk={id:event.pointerId,points:[tracePoint(event)]};
  ink.push(activeInk.points);
  drawWriting(writingCanvas.getContext("2d"));
});
writingCanvas.addEventListener("pointermove",(event)=>{
  if(activeInk?.id!==event.pointerId) return;
  activeInk.points.push(tracePoint(event));
  drawWriting(writingCanvas.getContext("2d"));
});
function releaseTrace(event) { if(activeInk?.id===event.pointerId) activeInk=null; }
writingCanvas.addEventListener("pointerup",releaseTrace);
writingCanvas.addEventListener("pointercancel",releaseTrace);
writingCanvas.addEventListener("lostpointercapture",releaseTrace);
function resetInk() {
  cancelAnimationFrame(demoFrame);demoFrame=0;clearTimeout(reviewTimer);$("guideLayer").hidden=true;$("coachName").textContent="Pofik göstersin";$("coachShow").setAttribute("aria-pressed","false");
  ink=[];
  activeInk=null;
  $("traceResult").textContent="";
  delete $("traceResult").dataset.grade;
  $("caseFeedback").textContent="";
  if (writingMode==="line" && Object.hasOwn(lineShapes,traceChoice) || writingMode==="letter" && Object.hasOwn(letterShapes,traceChoice)) drawWriting(writingCanvas.getContext("2d"));
}
$("undoWriting").addEventListener("click",()=>{if(activeInk)return;ink.pop();drawWriting(writingCanvas.getContext("2d"));});
$("clearWriting").addEventListener("click",resetInk);
function sampledTrail(paths,spacing=9) {
  const points=[];
  for(const path of paths){
    if(!path.length) continue;
    points.push(path[0]);
    for(let index=1;index<path.length;index+=1){
      const [x,y]=path[index-1], [a,b]=path[index];
      const steps=Math.max(1,Math.ceil(Math.hypot(a-x,b-y)/spacing));
      for(let k=1;k<=steps;k+=1) points.push([x+(a-x)*k/steps,y+(b-y)*k/steps]);
    }
  }
  return points;
}
function compareTrace(guides,drawn,threshold=19){
  const sample=sampledTrail(drawn),guide=sampledTrail(guides);
  if(sample.length<3 || !guide.length) return {grade:"empty",coverage:0,precision:0};
  const near=(point,set)=>set.some(([x,y])=>(point[0]-x)**2+(point[1]-y)**2<=threshold**2);
  const coverage=guide.filter(point=>near(point,sample)).length/guide.length;
  const precision=sample.filter(point=>near(point,guide)).length/sample.length;
  const worstStroke=Math.min(...guides.map(path=>{
    const points=sampledTrail([path]);
    return points.filter(point=>near(point,sample)).length/points.length;
  }));
  const grade=coverage>=0.78&&precision>=0.73&&worstStroke>=0.60?"good":coverage>=0.30&&precision>=0.48?"partial":"retry";
  return {grade,coverage,precision,worstStroke};
}
const coach=$("coach"),guideCat=document.querySelector(".pofik-head .mascot").cloneNode(true);
$("coachShow").prepend(guideCat.cloneNode(true));$("guideLayer").append(guideCat);
let demoFrame=0,reviewTimer=0;
const signs={good:["✓","Harika!"],partial:["◐","Biraz daha"],retry:["↻","Tekrar dene"],empty:["✎","Sıra sende"]};
function clearReview(){
 clearTimeout(reviewTimer);
 $("traceResult").replaceChildren();$("caseFeedback").replaceChildren();
 delete $("traceResult").dataset.grade;
 $("bigTraceLabel").textContent="Büyük "+traceChoice;
 $("smallTraceLabel").textContent="Küçük "+traceChoice.toLocaleLowerCase("tr");
}
function badge(g){
 const span=document.createElement("span");span.className="gradeIcon "+g;span.textContent=signs[g][0];span.setAttribute("aria-label",signs[g][1]);span.setAttribute("role","img");return span;
}
function reviewInk(){
 clearTimeout(reviewTimer);
 if(activeInk||demoFrame||$("traceActivity").hidden)return;
 const letters=writingMode==="letter";
 const group=letters?eachLetterFeedback():[];
 let grade=compareTrace(scaledPaths(),ink,letters?19:22).grade;
 if(letters){
  group.forEach(({grade:g},i)=>{
   const label=$(i?"smallTraceLabel":"bigTraceLabel");
   label.replaceChildren(badge(g),document.createTextNode((i?"Küçük "+traceChoice.toLocaleLowerCase("tr"):"Büyük "+traceChoice)+" · "+signs[g][1]));
  });
  if(group.every(v=>v.grade==="good"))grade="good";
  else if(group.some(v=>v.grade==="good"||v.grade==="partial"))grade="partial";
 }
 const note={good:"Harika! Çizimi tamamladın.",partial:letters?"İşaretlere bak. Eksik kısmı tamamla.":"Kesik çizgileri izlemeye devam et.",retry:"Yeşil noktadan başlayıp çizgiyi yeniden izle.",empty:"Yeşil noktadan başla."};
 if(grade==="good")recordDaily(letters?"letter":"trace");const out=$("traceResult");out.dataset.grade=grade;out.replaceChildren(badge(grade),document.createTextNode(note[grade]));
}
function finishCoach(){
 cancelAnimationFrame(demoFrame);demoFrame=0;$("guideLayer").hidden=true;
 $("coachName").textContent="Pofik göstersin";$("coachShow").setAttribute("aria-pressed","false");
 if(["line","letter"].includes(writingMode))drawWriting(writingCanvas.getContext("2d"));
}
function playCoach(){stopGlow();
 if(demoFrame){finishCoach();return}
 clearTimeout(reviewTimer);
 const paths=scaledPaths().map(p=>sampledTrail([p],3)).filter(p=>p.length);
 const ctx=writingCanvas.getContext("2d");
 let i=0,start=0;
 $("coachName").textContent="■ Durdur";$("coachShow").setAttribute("aria-pressed","true");$("guideLayer").hidden=false;
 function tick(t){
  if(!start)start=t;
  const points=paths[i],elapsed=t-start,duration=Math.max(250,points.length*11);
  const end=Math.min(points.length,1+Math.floor(points.length*Math.max(0,elapsed-230)/duration));
  drawWriting(ctx,false);ctx.lineCap="round";ctx.lineJoin="round";ctx.lineWidth=8;ctx.strokeStyle="#087d66";
  for(let k=0;k<i;k++)tracePath(ctx,paths[k]);
  tracePath(ctx,points.slice(0,end));
  const [x,y]=points[end-1];
  ctx.beginPath();ctx.arc(x,y,10,0,2*Math.PI);ctx.fillStyle="#ffbe25";ctx.fill();ctx.strokeStyle="#8b4708";ctx.lineWidth=3;ctx.stroke();

  guideCat.style.left=Math.min(94,Math.max(6,x/7.8))+"%";
  guideCat.style.top=y/3.2+"%";
  if(elapsed>duration+430+(i===paths.length-1?650:0)){
   start=0;if(++i===paths.length){finishCoach();return}
  }
  demoFrame=requestAnimationFrame(tick);
 }
 demoFrame=requestAnimationFrame(tick);
}
$("coachShow").onclick=playCoach;
$("checkWriting").onclick=()=>{if(demoFrame)finishCoach();reviewInk()};
writingCanvas.addEventListener("pointerdown",()=>{if(demoFrame)finishCoach();clearReview()},true);
writingCanvas.addEventListener("lostpointercapture",()=>{if(!activeInk&&!demoFrame&&ink.length)reviewTimer=setTimeout(reviewInk,850)});
$("undoWriting").addEventListener("click",()=>{if(demoFrame)finishCoach();clearReview();if(ink.length)reviewInk()});
let entryMode="tiles",wordStep=0,wordPen=null,wordInk=[],voiceSeq=0;
function voiceOptions(){
 if(!window.speechSynthesis)return [];
 const voices=speechSynthesis.getVoices().filter(v=>/^tr([-_]|$)/i.test(v.lang));
 const rank=v=>/emel|filiz|yelda|gül|seda|ayşe|female|kadın/i.test(v.name)?3:/google/i.test(v.name)?2:/tolga|ahmet|mehmet/i.test(v.name)?0:1;
 return voices.sort((a,b)=>rank(b)-rank(a));
}
let cloudAudio=null,cloudLink=null;let voiceRequest=null;const usePofikCloud=false;
function hush(){
 voiceSeq++;
 voiceRequest?.abort();voiceRequest=null;
 if(cloudAudio)cloudAudio.pause();cloudAudio=null;
 if(cloudLink)URL.revokeObjectURL(cloudLink);cloudLink=null;
 if(window.speechSynthesis)speechSynthesis.cancel();
 document.querySelectorAll(".earPlay").forEach(b=>b.setAttribute("aria-pressed","false"));
 $("chatStop").hidden=true;
}
function speechParts(text){
 let s=text.replace(/\[([^\]]+)\]\([^)]+\)/g,"$1").replace(/[✓◐↻✎🔊*_#`]/gu,"").replace(/\s+/g," ").trim(),parts=[];
 while(s.length>820){
 const part=s.slice(0,820);
 let cut=Math.max(...[". ","? ","! "].map(p=>part.lastIndexOf(p)));
 if(cut<280)cut=part.lastIndexOf(" ");
 cut=cut>0?cut+1:820;
 parts.push(s.slice(0,cut).trim());s=s.slice(cut).trim();
 }
 if(s)parts.push(s);return parts;
}
function narrate(text,btn){
 const stop=btn?.getAttribute("aria-pressed")==="true";hush();if(stop||!text)return;
 const msg=$("audioNotice");msg.textContent="";$("chatVoiceNote").textContent="";
 const id=voiceSeq,voices=voiceOptions(),chosen=voices[0];
 const parts=speechParts(text),cloud=usePofikCloud;
 const chat=btn?.classList.contains("replyAudio");
 function fail(message){if(id!==voiceSeq)return;hush();(chat?$("chatVoiceNote"):msg).textContent=message}
 btn?.setAttribute("aria-pressed","true");$("chatStop").hidden=!chat;
 async function next(){
  if(id!==voiceSeq)return;
  if(cloudLink){URL.revokeObjectURL(cloudLink);cloudLink=null}
  if(!parts.length){hush();return}
  const chunk=parts.shift();
  if(cloud){
   try{
    voiceRequest=new AbortController();
    const res=await fetch("/api/voice",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({text:chunk}),signal:voiceRequest.signal});
    if(!res.ok)throw Error();
    const blob=await res.blob();if(id!==voiceSeq)return;
    cloudLink=URL.createObjectURL(blob);cloudAudio=new Audio(cloudLink);
    cloudAudio.onended=next;cloudAudio.onerror=()=>fail("Ses açılamadı. Dinle düğmesine tekrar bas.");
    await cloudAudio.play();return;
   }catch{fail("Pofik şu anda konuşamıyor. Biraz sonra tekrar dene.");return}
  }
  if(!window.speechSynthesis){fail("Bu tarayıcı seslendirmeyi desteklemiyor.");return}
  const u=new SpeechSynthesisUtterance(chunk);u.lang="tr-TR";if(chosen)u.voice=chosen;
  u.rate=1.02;u.pitch=1.03;u.volume=.94;
  u.onend=next;u.onerror=()=>fail("Ses çalınamadı. Dinle düğmesine tekrar bas.");
  speechSynthesis.speak(u);
 }
 next();
}
$("chatAuto").checked=readLocal("pofik.auto",false)===true;
$("chatAuto").onchange=()=>{saveLocal("pofik.auto",$("chatAuto").checked);if(!$("chatAuto").checked)hush()};
$("chatStop").onclick=hush;
function listenButton(b,fn){
 b.classList.add("earPlay");b.replaceChildren(guideCat.cloneNode(true),document.createTextNode("🔊 Dinle"));
 b.setAttribute("aria-pressed","false");b.onclick=()=>narrate(fn(),b);
}
listenButton($("coachSpeak"),()=>{
 const task=writingMode==="letter"?"Büyük "+traceChoice+" ve küçük "+traceChoice.toLocaleLowerCase("tr"):lineLabels[traceChoice];
 return task+". "+($("traceResult").textContent||"Yeşil noktadan başla. Kesik çizgiyi izle. Pofik göstersin düğmesine basarak izleyebilirsin.")+(writingMode==="letter"&&$("traceResult").textContent?eachLetterFeedback().map(v=>v.label+". "+signs[v.grade][1]+".").join(" "):"");
});
listenButton($("textListen"),()=>{
 const result=$("textResult").textContent;
 if(writingMode==="sentence")return $("writePrompt").textContent+" "+$("writeExample").textContent+" "+result;
 const word=writingWords[textChoice];
 return result+" Sözcüğümüz "+word+". "+(entryMode==="pen"?(wordStep===word.length?"Tüm harfleri yazdın.":"Şimdi "+word[wordStep]+" harfini yeşil noktadan başlayarak çiz. Sonra kontrol et.") : entryMode==="tiles"?"Harfleri sırayla seç. "+[...word].join(". ")+".":"Klavyeyle yaz ve kontrol et.");
});
listenButton($("playListen"),()=>{
 const panel=$(current+"Game");
 const tips={color:"Bir renk seç. Sonra resimde boyamak istediğin yere dokun.",pattern:"Sırayı takip et. Sence şimdi çiçek mi, yaprak mı, tohum mu gelmeli?",nature:"Tohumun nasıl büyüdüğünü düşün. Aşamaları sıraya koy.",words:$("wordType").textContent+". "+$("wordSign").textContent+". "+Array.from($("wordChoices").children).map(b=>b.textContent).join(". ")};
 return worlds[current].title+". "+(tips[current]||worlds[current].goal)+" "+Array.from(panel.querySelectorAll('[role=status],.mini-feedback')).filter(e=>e.offsetWidth).map(e=>e.textContent).join(". ").slice(0,250);
});
function updateWordValue(v){
 $("writingText").value=v;$("writingText").dispatchEvent(new Event("input"));$("textResult").textContent="";wordBoxes();
}
function wordBoxes(){
 const word=writingWords[textChoice],pen=entryMode==="pen",typed=$("writingText").value;
 $("wordBoxes").replaceChildren(...[...word].map((l,i)=>{
 const box=document.createElement("span");box.textContent=pen?l:typed[i]||"·";
 box.className=pen?(i<wordStep?"yes":i===wordStep?"now":""):typed[i]?(typed[i].toLocaleLowerCase("tr")===l?"yes":"no"):"";
 return box;
 }));
}
function penPaths(){return scaleTrace(smallLetterShapes[writingWords[textChoice][wordStep].toLocaleUpperCase("tr")],115,4,210,260)}
function drawPen(){stopGlow();
 const c=$("wordCanvas"),ctx=c.getContext("2d");ctx.clearRect(0,0,c.width,c.height);
 ctx.lineWidth=1;ctx.strokeStyle="#b7c9e3";for(const y of [46,110,227,253])tracePath(ctx,[[12,y],[428,y]]);
 if(wordStep>=writingWords[textChoice].length)return;
 ctx.lineCap="round";ctx.lineJoin="round";ctx.setLineDash([7,10]);ctx.lineWidth=6;ctx.strokeStyle="#8194af";
 for(const p of penPaths())tracePath(ctx,p);ctx.setLineDash([]);
 for(const p of penPaths()){ctx.beginPath();ctx.arc(...p[0],7,0,7);ctx.fillStyle="#03865d";ctx.fill()}
 ctx.strokeStyle="#175db7";ctx.lineWidth=8;for(const p of wordInk)tracePath(ctx,p);glowTrace(c,wordInk.length?null:penPaths());
}
function resetWordPen(){wordPen=null;wordInk=[];drawPen()}
function wordUI(){
 const word=writingMode==="word",pen=word&&entryMode==="pen",tiles=word&&entryMode==="tiles";
 $("wordEntry").hidden=!word;$("wordTiles").hidden=!tiles;$("wordDraw").hidden=!pen;
 $("standardWrite").hidden=tiles||pen;$("checkText").parentElement.hidden=pen;
 document.querySelectorAll("[data-entry]").forEach(b=>b.setAttribute("aria-pressed",b.dataset.entry===entryMode));
 if(word){wordBoxes();if(pen){const done=wordStep>=writingWords[textChoice].length;
 $("penArea").hidden=done;$("penNext").hidden=!done;drawPen()}}
}
document.querySelectorAll("[data-entry]").forEach(b=>b.onclick=()=>{hush();entryMode=b.dataset.entry;$("textResult").textContent="";wordUI()});
for(const l of "abcçdefgğhıijklmnoöprsştuüvyz"){
 const b=document.createElement("button");b.type="button";b.textContent=l;b.onclick=()=>{
 const typed=$("writingText").value,word=writingWords[textChoice];
 if(typed.length>=word.length){$("textResult").textContent="↶ Bir harfi sil veya yazdığın sözcüğü kontrol et.";return}
 updateWordValue(typed+l);
 if(typed+l===word)recordDaily("word");if(typed+l===word)$("textResult").textContent="✓ Harika! "+word+" sözcüğünü tamamladın.";
 };$("alphabet").append(b);
}
$("eraseLetter").onclick=()=>updateWordValue($("writingText").value.slice(0,-1));
$("eraseWord").onclick=()=>updateWordValue("");
const wc=$("wordCanvas");
function penPoint(e){const r=wc.getBoundingClientRect();return [(e.clientX-r.left)*440/r.width,(e.clientY-r.top)*270/r.height]}
wc.onpointerdown=e=>{if(wordPen||e.button!==0)return;e.preventDefault();wc.setPointerCapture(e.pointerId);wordPen={id:e.pointerId,p:[penPoint(e)]};wordInk.push(wordPen.p);$("textResult").textContent="";drawPen()};
wc.onpointermove=e=>{if(wordPen?.id===e.pointerId){wordPen.p.push(penPoint(e));drawPen()}};
wc.onpointerup=wc.onpointercancel=wc.onlostpointercapture=e=>{if(wordPen?.id===e.pointerId)wordPen=null};
$("penClear").onclick=()=>{resetWordPen();$("textResult").textContent=""};
$("penCheck").onclick=()=>{
 if(wordPen)return;
 const word=writingWords[textChoice],grade=compareTrace(penPaths(),wordInk,18).grade;
 if(grade==="good"){
 wordStep++;if(wordStep===word.length)recordDaily("word");wordUI();resetWordPen();
 $("textResult").textContent=wordStep===word.length?"✓ Harika! "+word+" sözcüğünü yazdın.":"✓ Çok güzel! Şimdi "+word[wordStep]+" harfini çiz.";
 }else $("textResult").textContent=signs[grade].join(" ")+". Yeşil noktadan başlayarak kesik çizgiyi izle.";
};
$("penNext").onclick=()=>moveWriting(1);
function renderWriting() {stopGlow();
 hush();wordStep=0;wordInk=[];wordPen=null;
  const trace=writingMode==="line"||writingMode==="letter";
  $("writingTitle").textContent=writingContent[writingMode].title;
  $("writingIntro").textContent=writingContent[writingMode].intro;
  $("traceActivity").hidden=!trace;
  $("traceLabels").hidden=writingMode!=="letter";
  $("textActivity").hidden=trace;
  document.querySelectorAll("[data-writing]").forEach(button=>button.setAttribute("aria-pressed",String(button.dataset.writing===writingMode)));
  $("traceChoices").replaceChildren();
  if(trace){
    $("traceChoices").classList.toggle("long-select",writingMode==="line");
    const options=writingMode==="line"?lineLabels:Object.fromEntries(Object.keys(letterShapes).map(letter=>[letter,letter]));
    if(!Object.hasOwn(options,traceChoice)) traceChoice=Object.keys(options)[0];
    if(writingMode==="letter"){
      $("bigTraceLabel").textContent="Büyük "+traceChoice;
      $("smallTraceLabel").textContent="Küçük "+traceChoice.toLocaleLowerCase("tr");
      writingCanvas.setAttribute("aria-label","Büyük "+traceChoice+" ve küçük "+traceChoice.toLocaleLowerCase("tr")+" yazı rehberi");
    }else writingCanvas.setAttribute("aria-label","Kesik çizgilerle işaretlenmiş yazı alıştırması");
    for(const [key,label] of Object.entries(options)){
      const button=document.createElement("button");
      button.className="button light";button.type="button";button.textContent=label;
      button.setAttribute("aria-pressed",String(key===traceChoice));
      button.addEventListener("click",()=>{traceChoice=key;resetInk();renderWriting();});
      $("traceChoices").append(button);
    }
    drawWriting(writingCanvas.getContext("2d"));
  } else {
    const word=writingWords[textChoice];
    const scene=picturePrompts[pictureChoice];
    const wordMode=writingMode==="word";
    $("writingCounter").textContent=(wordMode ? textChoice+1+" / "+writingWords.length+" sözcük" : pictureChoice+1+" / "+picturePrompts.length+" görsel");
    $("writingScene").hidden=wordMode;
    $("writingScene").replaceChildren();
    if(!wordMode){
      const art=document.createElement("canvas");
      art.width=720;art.height=208;art.setAttribute("role","img");art.setAttribute("aria-label",scene[1]);
      drawScene(art.getContext("2d"),pictureChoice);
      $("writingScene").append(art);
    }
    $("writePrompt").textContent=writingMode==="word"?"Bu sözcüğü yaz: "+word:"Resme bak. "+scene[2];
    $("writeExample").textContent=writingMode==="word"?"Harfler: "+[...word].join(" · "):scene[3];
    $("writingText").value=writingDrafts[writingMode]||"";wordUI();
    $("textResult").textContent="";
  }
}
document.querySelectorAll("[data-writing]").forEach((button)=>button.addEventListener("click",()=>{
  writingMode=button.dataset.writing;resetInk();renderWriting();
}));
$("writingText").addEventListener("input",()=>{
  writingDrafts[writingMode]=$("writingText").value;
  saveLocal("bahce.writing.v1",writingDrafts);
});
$("checkText").addEventListener("click",()=>{
  const value=$("writingText").value.trim();
  if (!value){$("textResult").textContent="Önce kendi yanıtını yaz.";return;}
  if(writingMode==="word"){
    if(value.toLocaleLowerCase("tr")!==writingWords[textChoice]) {
      $("textResult").textContent="↻ Sözcüğe tekrar bak. Harflerin sırasını örnekle karşılaştır.";
      return;
    }
    recordDaily("word");textChoice=(textChoice+1)%writingWords.length;
    writingDrafts.word="";
    saveLocal("bahce.writing.v1",writingDrafts);
    renderWriting();
    $("textResult").textContent="✓ Sözcük doğru. Şimdi yeni sözcüğü deneyebilirsin.";
    return;
  }
  const sentences=value.match(/[^.!?]+[.!?]/g)||[];
  const first=value.match(/\p{L}/u)?.[0];
  const big=first && first!==first.toLocaleLowerCase("tr");
  $("textResult").textContent=!big?"İlk cümlenin hangi harfle başladığına bak. Cümleye büyük harfle başla.":(sentences.length<2 || !/[.!?]$/.test(value))?"İki cümle yaz ve her birini nokta, soru işareti veya ünlemle bitir.":"İki cümlenin biçimi hazır. İkinci cümle, ilk cümlede anlattığın şeye bir ayrıntı katıyor mu? Bir kez sesli oku.";
});
$("writingPrint").addEventListener("click",()=>{
  const page=$("paperCard");
  const heading=document.createElement("h1");heading.textContent=writingContent[writingMode].title;
  const instructions=document.createElement("p");instructions.textContent=writingContent[writingMode].intro;
  page.replaceChildren(heading,instructions);
  if(writingMode==="line"||writingMode==="letter"){
    const card=document.createElement("canvas");card.width=780;card.height=320;drawWriting(card.getContext("2d"),false);
    const image=document.createElement("img");image.src=card.toDataURL();image.alt="Yazı rehber çizgileri";image.style.width="100%";page.append(image);
  }else{
    const prompt=document.createElement("p");prompt.textContent=$("writePrompt").textContent;page.append(prompt);
    for(let i=0;i<5;i++){const line=document.createElement("p");line.textContent="____________________________________________________________";page.append(line);}
  }
  window.print();
});
$("prevWriting").addEventListener("click",()=>moveWriting(-1));
$("nextWriting").addEventListener("click",()=>moveWriting(1));
function moveWriting(direction){
  if(writingMode==="word"){
    textChoice=(textChoice+direction+writingWords.length)%writingWords.length;
    writingDrafts.word="";
  } else {
    pictureChoice=(pictureChoice+direction+picturePrompts.length)%picturePrompts.length;
    writingDrafts.sentence="";
  }
  saveLocal("bahce.writing.v1",writingDrafts);
  renderWriting();
}
function primaryContext(){return JSON.stringify({çalışma:writingMode==="word"?writingWords[textChoice]:writingMode==="letter"?traceChoice:writingMode==="line"?lineLabels[traceChoice]:picturePrompts[pictureChoice][2],bölüm:"İlkokul yazı çalışmaları",etkinlik:writingContent[writingMode].title,yönerge:writingContent[writingMode].intro});}

const experimentLibrary={
  shadow:{
    title:"Cisim ışığa yaklaşınca gölgenin boyu nasıl değişir?",short:"Işık ve gölge",inventory:["el feneri","masa lambası","kâğıt","duvar","oyuncak figür","karton","cetvel"],
    rule:"Işık kaynağı ile perdeyi sabit tut. Cismi aynı yönde hareket ettir. Yalnızca cismin ışığa uzaklığını değiştir.",
    plans:[
      {title:"El feneri ve kâğıt perde",items:["el feneri","kâğıt","oyuncak figür","cetvel"],steps:["Duvara veya dik bir yüzeye beyaz kâğıdı yerleştir. El fenerini masaya sabitle ve kâğıda çevir.","Figürü ışık ile kâğıt arasına koy. Gölgenin yüksekliğini cetvelle ölç ve yaz.","Figürü ışığa yaklaştırıp aynı ölçümü bir kez daha yap. Feneri ve kâğıdı oynatma."],question:"İki ölçümü karşılaştır. Figür ışığa yaklaşınca gölgesi nasıl değişti?"},
      {title:"Masa lambası ve duvar",items:["masa lambası","duvar","karton"],steps:["Açık renkli duvarı perde olarak kullan. Serin bir LED masa lambasını duvara doğru çevir.","Dik duran mat kartonun gölgesine bak. Kartonu lambaya biraz yaklaştır; lambayı ve duvarı sabit tut.","İki konumdaki gölgenin yüksekliğini, duvardaki sabit bir çizgiye bakarak karşılaştır."],question:"Gölgenin boyu hangi konumda daha büyük oldu?"}
    ]
  },


  bridge:{
    title:"Kâğıdın şekli taşıdığı yükü değiştirir mi?", short:"Kâğıt köprünün dayanıklılığı", inventory:["kâğıt","kitap","bozuk para","silgi","kutu"],
    rule:"Kâğıt boyutu, destek aralığı ve yükün konulduğu yer aynı olsun. Yalnızca kâğıdın şeklini değiştir.",
    plans:[
      {title:"Kitap ve bozuk parayla köprü",items:["kâğıt","kitap","bozuk para"],steps:["Eş boyda iki kâğıttan birini düz bırak, diğerini akordeon biçiminde katla.","İki kitapla bir açıklık oluştur. Her köprüyü sırayla aynı iki kitaba yerleştir.","Aynı tür bozuk paraları köprünün ortasına birer birer koy. Köprü çökmeden önce taşıdığı para sayısını yaz."],question:"Her köprü kaç bozuk para taşıdı? Sonucu hangi ölçümün destekliyor?"},
      {title:"Kutu ve silgiyle köprü",items:["kâğıt","kutu","silgi"],steps:["İki eş yükseklikte kutuyu destek olarak kullan. Bir düz, bir akordeon kâğıt hazırla.","Kutuların yerini değiştirmeden iki köprüyü sırayla dene.","Aynı boy ve türden küçük silgileri ortasına tek tek yerleştir. Çökmeden önceki silgi sayısını yaz."],question:"Kutular aynı aralıktayken hangi kâğıt daha çok silgi taşıdı?"},
      {title:"Kitap ve silgiyle köprü",items:["kâğıt","kitap","silgi"],steps:["Eş yükseklikte iki kitabı aralarında bir boşluk kalacak şekilde yerleştir. Eş boyda iki kâğıt kullan. Birini düz bırak, diğerini akordeon biçiminde katla.","Kâğıtları sırayla kitapların arasına köprü gibi yerleştir. Her köprünün ortasına aynı tür ve boydaki silgileri tek tek koy.","Her köprünün çökmeden önce taşıdığı silgi sayısını ayrı ayrı kaydet."],question:"Kitapların arası aynı kaldığında hangi köprü daha çok silgi taşıdı?"}
    ]
  },
  friction:{
    title:"Yüzey değişince cisim ne kadar uzağa gider?",short:"Yüzey ve hareket",inventory:["karton","kitap","oyuncak araba","kumaş","kâğıt","cetvel","ip"],
    rule:"Aynı arabayı itmeden aynı noktadan bırak. Rampanın eğimini ve ölçüm başlangıcını değiştirme; yalnızca düz zeminin kaplamasını değiştir.",
    plans:[
      {title:"Kâğıt ve kumaş pist",items:["karton","kitap","oyuncak araba","kumaş","kâğıt","cetvel"],steps:["Kartonu kitaba dayayıp alçak bir rampa kur. Rampanın bitişinden sonra uzanan düz zemine önce kâğıt ser.","Arabayı aynı noktadan bırak. Rampanın bitiminden durduğu yere kadar aldığı yolu cetvelle ölç.","Kâğıdı kumaşla değiştir ve aynı ölçümü tekrarla. Her zeminde iki deneme yap."],question:"Araba hangi pistte daha kısa yol aldı? Tekrarlarında benzer sonuçlar aldın mı?"},
      {title:"Cetvelsiz yüzey karşılaştırması",items:["karton","kitap","oyuncak araba","kumaş","kâğıt","ip"],steps:["Kartonu kitaba dayayarak alçak bir rampa kur. Arabanın geçeceği düz zemine önce kâğıt, ikinci denemede kumaş ser. Arabayı hep aynı noktadan bırak.","Rampanın sonundan arabanın durduğu yere uzanan mesafeyi her seferinde iple işaretle.","İki ipi yan yana koy ve hangisinin daha uzun olduğunu kaydet."],question:"Cetvel olmasa da karşılaştırma için hangi ölçüm kanıtını kullandın?"}
    ]
  },
  water:{
    title:"Hangi malzeme daha çok su tutar?",short:"Su emme",inventory:["peçete","kâğıt","kumaş","kaşık","tabak","su"],
    rule:"Parçalar eş boyda olsun. Aynı kaşıkla aynı miktarda su ekle. Eşit süre bekle ve tabakta kalan suyu karşılaştır.",
    plans:[
      {title:"Peçete ve yazı kâğıdı",items:["peçete","kâğıt","kaşık","tabak","su"],steps:["Eş boyda bir peçete ve bir yazı kâğıdı parçası hazırlayıp ayrı tabaklara koy.","İkisine eşit miktarda suyu aynı kaşıkla yavaşça dök. İkisinde de eşit süre bekle.","Parçaları kaldırınca tabaklarda kalan suyu karşılaştır. Yeni parçalarla deneyi bir kez daha yap."],question:"Hangi tabakta daha az su kaldı? Bu gözlem aynı süre ve miktarda tekrarlandı mı?"},
      {title:"Kumaş ve yazı kâğıdı",items:["kumaş","kâğıt","kaşık","tabak","su"],steps:["Temiz kumaştan ve kâğıttan eş alanlı birer parça al ve aynı biçimdeki tabaklara koy.","İkisine de aynı kaşıkla eşit miktarda su dök ve eşit süre bekle.","Parçaları kaldırıp tabakta kalan suyu karşılaştır. Farkı gözlem cümlesi olarak yaz."],question:"Bu denediğin kumaş parçası, kâğıda göre daha az mı daha çok mu su tuttu?"}
    ]
  }
};
const B=experimentLibrary.bridge.plans;
B.push({...B[0],title:"Kutu ve bozuk parayla köprü",items:["kâğıt","kutu","bozuk para"],steps:[B[0].steps[0],"İki eş yükseklikte sağlam kutunun arasına boşluk bırak. İki kâğıdı sırayla aynı açıklığa yerleştir.",B[0].steps[2]]});
function addLab(key,short,title,rule,options){
 const plans=options.map(([title,items,steps,question])=>({title,items,steps,question}));
 experimentLibrary[key]={short,title,rule,plans,inventory:[...new Set(plans.flatMap(p=>p.items))]};
}
addLab("fall","Hava direnci","Kâğıdın şekli düşme süresini etkiler mi?","Aynı tür ve boyda iki yaprak kullan. Yüksekliği ve bırakma anını sabit tut.",[
 ["Düz ve buruşturulmuş kâğıt",["kâğıt"],["Bir yaprağı top gibi buruştur. Diğerini düz bırak.","Ayakta, iki yaprağı bel hizasında tut. Düz kâğıt yere paralel olsun.","İkisini de itmeden aynı anda bırak. Önce yere değeni kaydet.","Ellerini değiştirerek üç kez daha dene. Sonuçları karşılaştır."],"Hangi şekil havaya daha geniş bir yüzey sundu? Bu durum düşüşü nasıl etkilemiş olabilir?"]]);
addLab("balance","Denge noktası","Bir uca yük ekleyince denge noktası nereye kayar?","Desteği ve yükü her tekrarda aynı türden seç. Yükü hep aynı uca koy.",["silgi","bozuk para"].map(x=>[
 "Cetvel ve "+x,["cetvel","kalem",x],["Masaya köşeli bir kalem yerleştir. Cetveli kalemin üzerine dik açıyla yatır.","Cetveli yavaşça kaydır. İki ucu da masaya değmediğinde kalemin hizasındaki sayıyı yaz.","Sıfır ucuna bir "+x+" koy. Yükü oynatmadan cetveli yeniden dengele.","Yeni değeri yaz. Yükü kaldırıp ilk ölçümü tekrarla."],"İkinci denge noktası yükün olduğu uca yaklaştı mı? İki değer arasında kaç santimetre var?"]));
addLab("sound","Titreşim ve ses","Serbest uç kısalınca ses nasıl değişir?","Cetveli aynı masada tut. İki denemede de ucu aynı küçük miktarda esnet.",[
 ["Titreşen cetvel",["cetvel"],["Esnek plastik cetvelin yaklaşık üçte birini masa kenarından dışarı uzat.","Masada kalan bölümü elinle bastır. Serbest ucu çok hafifçe aşağı çekip bırak.","Sesi dinle ve titreşimi izle. Serbest uzunluğu yarıya indirip tekrar dene."],"Hangi konumda daha ince ses duydun? Titreşimin hızıyla sesin inceliği arasında nasıl bir ilişki olabilir?"]]);
const replacements={
 bridge:[["kitap","kutu","İki eş yükseklikte, sağlam destek kullan. Aralık değişmesin."],["bozuk para","silgi","Aynı tür ve boyda yükler kullan. İki köprüyü de aynı yük birimiyle ölç."]],
 water:[["peçete","kumaş","Karşılaştırdığın örnek değişir. Aynı alanı ve su miktarını koru, sonucu sadece denediğin örnekler için yorumla."]],
 friction:[["cetvel","ip","İple mesafeleri yan yana karşılaştırabilirsin. Ölçek olmadan santimetre değeri yazma."]],
 balance:[["silgi","bozuk para","Yük değişince denge noktası da değişebilir. İki ölçümü baştan al."]]
};
const catalog=Object.entries(experimentLibrary);
const stock=[...new Set(catalog.flatMap(([,g])=>g.inventory))].sort((a,b)=>a.localeCompare(b,"tr"));
let browse=true;
function labButton(text,action,style="button light"){
 const b=planElement("button",text,style);b.type="button";b.onclick=action;return b;
}
const labArt={
 "kâğıt":'<path fill="#fff" d="M14 5h22l10 10v33H14z"/><path fill="#a6dcff" d="M36 5v11h10M21 23h17m-17 7h17m-17 7h10"/>',
 "kitap":'<path fill="#ff7686" d="M7 12l32-6 11 8v27l-32 7L7 40z"/><path fill="white" d="M7 38l32-7 11 8-32 7z"/><path d="M39 6v25M15 19l16-3"/>',
 "kutu":'<path fill="#ffbe65" d="M5 16l22-10 23 9v24l-23 10L5 39z"/><path d="M5 16l22 10 23-11M27 26v23M16 11l22 10v10"/>',
 "silgi":'<path fill="#ff859f" d="M4 35L31 8l20 18-21 20H15z"/><path fill="#9ee2fe" d="M17 22L31 8l20 18-14 14z"/>',
 "kalem":'<path fill="#ffcc40" d="M6 48l4-15L39 4l12 12-29 29z"/><path fill="#ffacb4" d="M31 12l8-8 12 12-8 8z"/><path fill="white" d="M6 48l4-15 12 12z"/>',
 "cetvel":'<g transform="rotate(-33 28 27)"><rect x="2" y="17" width="52" height="20" rx="3" fill="#ffd551"/><path d="M9 17v10m7-10v6m7-6v10m7-10v6m7-6v10m7-10v6"/></g>',
 "bozuk para":'<circle cx="28" cy="27" r="21" fill="#ffbf31"/><circle cx="28" cy="27" r="15" fill="#ffeb86"/><path d="M23 23l6-5v18m-5 0h10"/>',
 "su":'<path fill="#61c4ff" d="M28 4Q-5 47 28 49Q61 47 28 4Z"/><path stroke="white" stroke-width="4" d="M20 30q-2 7 5 9"/>',
 "duvar":'<path fill="#ffa78a" d="M4 10h48v36H4z"/><path d="M4 22h48M4 34h48M17 10v12m22-12v12M28 22v12M17 34v12m22-12v12"/>',
 "karton":'<path fill="#e3ae72" d="M5 16L36 6l15 31-31 10z"/><path d="M10 23l29-10M13 29l29-10M16 35l29-10"/>',
 "ip":'<path fill="none" stroke="#8a55c5" stroke-width="5" d="M4 40C47 53 52 4 22 9S6 54 50 28"/>',
 "tabak":'<ellipse cx="28" cy="28" rx="25" ry="16" fill="#a9ebee"/><ellipse cx="28" cy="28" rx="17" ry="10" fill="#fff"/>',
 "kaşık":'<path fill="#c4d7ec" d="M6 44l23-22C24 6 49-1 49 13q0 15-15 14L12 50z"/>',
 "oyuncak araba":'<path fill="#ff736a" d="M3 37V24l10-2 8-11h16l8 12 8 3v11z"/><path fill="#cdf6ff" d="M17 23l6-9h12l6 9z"/><circle cx="15" cy="38" r="6" fill="#fff"/><circle cx="42" cy="38" r="6" fill="#fff"/>',
 "el feneri":'<path fill="#ffbb39" d="M5 40l21-21 1-9 7-6 18 18-7 7-9 1-21 20z"/><path d="M27 10l18 19M18 34l6-6"/>',
 "masa lambası":'<path fill="#75d6be" d="M20 10l19-5 11 20H23zM8 46h32l-4-6H12z"/><path d="M20 10L6 23l14 17"/><path fill="#ffda32" d="M31 25q5 14 11 0z"/>',
 "oyuncak figür":'<circle cx="28" cy="13" r="9" fill="#ffce81"/><path fill="#56d7ae" d="M17 24h22l10 10-5 5-6-5v15h-8V39h-4v10h-8V34l-6 5-5-5z"/>',
 "kumaş":'<path fill="#c7a5f8" d="M5 12Q16 5 27 12T51 12v32Q39 51 27 44T5 44z"/><path d="M12 16v23m10-22v22m10-19v20m11-20v21"/>',
 "peçete":'<path fill="#fff" d="M6 43L36 6l14 37z"/><path fill="#ffd5df" d="M6 43L17 11l19 32z"/>'
};
const labNotes=readLocal("garden.predict",{}),labDrafts={};
const capLab=x=>x[0].toLocaleUpperCase("tr")+x.slice(1);
function labJump(id){labStage(id==="labBench"?1:!browse&&selectedPlan()?3:2);
 const el=$(id);el.tabIndex=-1;el.focus({preventScroll:true});el.scrollIntoView({block:"start"});
}
function labOpen(key,index=null){
 browse=false;activeGoal=key;activePlan=index;renderPlanner();labJump(index===null?"labBench":"experimentPlans");
}
$("byStock").onclick=()=>{if(browse&&supplies.size&&catalog.some(([,g])=>g.plans.some(matchesPlan))){labJump("experimentPlans");return}browse=true;activePlan=null;renderPlanner();labJump("labBench")};
$("byGoal").onclick=()=>labOpen(activeGoal);
$("emptyBag").onclick=()=>{supplies.clear();activePlan=null;saveLocal("bahce.experiment.supplies",[]);renderPlanner()};
$("goResults").onclick=()=>labJump("experimentPlans");
function showStock(){
 const goal=experimentLibrary[activeGoal];
 $("byStock").setAttribute("aria-pressed",browse);
 $("byGoal").setAttribute("aria-pressed",!browse);
 $("pickGoal").hidden=browse;goalControl.value=activeGoal;
 $("stockCount").textContent=browse?"Masanda neler var?":"Bu malzemelerden hangileri sende var?";
 $("inventory").replaceChildren(...(browse?Object.keys(labArt):goal.inventory).map(x=>{
 const b=labButton("",()=>{
 if(supplies.has(x))supplies.delete(x);else supplies.add(x);
 b.setAttribute("aria-pressed",supplies.has(x));saveLocal("bahce.experiment.supplies",[...supplies]);
 activePlan=null;renderPlanOptions();
 },"materialTile");
 b.setAttribute("aria-pressed",supplies.has(x));
 b.innerHTML='<svg aria-hidden="true" viewBox="0 0 56 54" stroke="#233e61" stroke-linejoin="round" stroke-linecap="round" stroke-width="2.2">'+labArt[x]+'</svg>';
 b.append(planElement("span",capLab(x)));return b;
 }));
}
function scanBag(){
 const box=$("experimentPlans"),ready=[],more=new Map(),near=[];
 for(const [k,g] of catalog){
  const rows=g.plans.map((p,i)=>({k,g,p,i,m:p.items.filter(x=>!supplies.has(x))})).sort((a,b)=>a.m.length-b.m.length);
  if(!rows[0].m.length){ready.push(rows[0]);continue}
  near.push(rows[0]);
  for(const {m} of rows)if(m.length===1){
   if(!more.has(m[0]))more.set(m[0],new Set());
   more.get(m[0]).add(g.short);
  }
 }
 $("stockCount").textContent=supplies.size?supplies.size+" malzeme seçtin":"Masanda neler var?";
 $("goResults").textContent=ready.length?"Deneyleri göster ("+ready.length+") ↓":"Eksikleri göster ↓";
 if(ready.length)$("bagStatus").textContent+=" Yapabileceğin deneyler: "+ready.map(r=>r.g.short).join(", ")+".";
 box.replaceChildren(planElement("h3",ready.length?"Yapabileceğin deneyler":"Nereden başlayabilirsin?"));
 if(!ready.length)box.append(planElement("p",supplies.size?"Bu seçimle henüz tam bir düzenek oluşmadı. En az malzeme gerektiren seçeneklere göz at.":"İki yaprak kâğıdın varsa kâğıdı seç. Düz ve buruşturulmuş kâğıtlardan hangisinin önce yere düştüğünü araştırabilirsin."));
 for(const {k,g,i,p} of ready){
  const card=planElement("div","","readyLab");
  card.append(planElement("div",g.short,"labKicker"),planElement("strong",g.title),planElement("p",p.items.map(capLab).join(" · ")),labButton("Deneye başla →",()=>labOpen(k,i),"button action"));box.append(card);
 }
 if(more.size)box.append(planElement("h4","Bir malzeme daha bulursan"));
 for(const [x,set] of [...more].sort((a,b)=>b[1].size-a[1].size)){
  box.append(labButton(capLab(x)+" ekle  →  "+[...set].join(" ve "),()=>{supplies.add(x);saveLocal("bahce.experiment.supplies",[...supplies]);renderPlanner();labJump("experimentPlans")},"unlockLab"));
 }
 const far=near.filter(r=>r.m.length>1).sort((a,b)=>a.m.length-b.m.length);
 if(far.length){const list=document.createElement("details");list.append(planElement("summary","Diğer deneyler ve eksikleri"));for(const {k,g,m} of far)list.append(labButton(g.short+"  ·  Eksik malzemeler: "+m.join(", "),()=>labOpen(k),"unlockLab"));box.append(list)}
 box.append(labButton("↑ Malzemeleri değiştir",()=>labJump("labBench")));
}
function suggestSwap(box,goal){
 const missing=goal.plans[0].items.filter(x=>!supplies.has(x));
 if(!missing.length)return;
 const card=planElement("div","","swapLab");
 card.append(planElement("strong","İlk düzenekte eksik olanlar: "+missing.join(", ")));
 for(const x of missing){
  const pair=(replacements[activeGoal]||[]).find(r=>r[0]===x);
  if(pair)card.append(planElement("p",capLab(x)+" → "+pair[1]+(supplies.has(pair[1])?" ✓ Elinde var. ":" · Bulabilirsen kullan. ")+pair[2]));
  else if(activeGoal!=="shadow")card.append(planElement("p",capLab(x)+" için bu deneyde kayıtlı bir alternatif yok."));
 }
 if(activeGoal==="shadow")card.append(planElement("p","Düzeneği birlikte değiştir. El feneri yerine serin LED masa lambası, kâğıt yerine açık renk duvar, figür yerine mat karton kullan. Cetvel olmadan sadece boyları karşılaştır."));
 box.append(card);
}

let activeGoal="bridge";
let activePlan=null;
const observations=readLocal("bahce.experiment.observations",{});
const restoredSupplies=readLocal("bahce.experiment.supplies",[]);
const supplies=new Set(Array.isArray(restoredSupplies)?restoredSupplies:[]);
const goalControl=$("experimentGoal");
for(const [key,goal] of Object.entries(experimentLibrary)){
  const option=document.createElement("option");
  option.value=key;option.textContent=goal.short;goalControl.append(option);
}
goalControl.addEventListener("change",()=>{activeGoal=goalControl.value;activePlan=null;renderPlanner();});
function renderPlanner(){showStock();renderPlanOptions()}
function matchesPlan(plan) { return plan.items.every((item)=>supplies.has(item)); }
function planElement(tag,text,className) {
  const element=document.createElement(tag);
  element.textContent=text;
  if(className) element.className=className;
  return element;
}
function renderPlanOptions() {labStage(1);
  $("bagStatus").textContent=supplies.size?"Seçtiklerin: "+[...supplies].join(", ")+".":"Başlamak için bir malzemeye dokun.";
  $("goResults").textContent="Düzenekleri göster ↓";
  if(browse)return scanBag();
  $("stockCount").textContent="Bu malzemelerden hangileri sende var?";
  $("bagStatus").textContent="";
  const goal=experimentLibrary[activeGoal];
  const container=$("experimentPlans");
  const ranked=goal.plans.map((plan,index)=>({plan,index,missing:plan.items.filter(item=>!supplies.has(item))})).sort((a,b)=>a.missing.length-b.missing.length);
  const suitable=ranked.filter(item=>!item.missing.length);
  if(activePlan===null&&suitable.length)activePlan=suitable[0].index;labStage(1);
  container.replaceChildren(planElement("h3",suitable.length ? suitable.length+" uygulanabilir düzenek" : "Uygun düzenek için eksik malzemeler"),planElement("p",goal.title,"caption"));
  suggestSwap(container,goal);
  if(!suitable.length) container.append(planElement("p","Aşağıdaki düzenekleri açarak eksik malzemeleri ve deney adımlarını inceleyebilirsin.","caption"));
  for(const item of ranked){
    const detail=document.createElement("details");
    detail.className="plan-card"+(item.missing.length?" missing-plan":"");
    detail.open=!item.missing.length && (activePlan===item.index || activePlan===null && suitable.length===1);
    const title=planElement("summary",item.plan.title);
    detail.append(title);
    if(item.missing.length){
 detail.append(planElement("p","Eksik: "+item.missing.join(", ")));
 for(const [a,b,note] of replacements[activeGoal]||[]){
 for(const [x,y] of [[a,b],[b,a]])if(item.missing.includes(x)){
 detail.append(planElement("p",capLab(x)+" yerine "+y+" kullanabilirsin. "+note));
 }}
 const preview=planElement("ol","");for(const t of item.plan.steps)preview.append(planElement("li",t));detail.append(preview);
}
    else {
      detail.append(planElement("p","Malzemeler: "+item.plan.items.join(", "),"caption"));
      const steps=document.createElement("ol");
      for(const step of item.plan.steps) steps.append(planElement("li",step));
      const ref=activeGoal+"/"+item.index;
      const pred=planElement("label","Başlamadan önce tahminin ne?","predict");
      const field=document.createElement("textarea");field.rows=2;field.maxLength=120;field.placeholder="Bence … çünkü …";field.value=labNotes[ref]||"";
      field.oninput=()=>{labNotes[ref]=field.value;saveLocal("garden.predict",labNotes)};pred.append(field);
      detail.append(pred,planElement("h4","Deneyin yapılışı"),steps,planElement("p",goal.rule,"plan-rule"),planElement("p",item.plan.question,"plan-question"));
      const choose=planElement("button",activePlan===item.index?"Seçili deney":"Bu düzeneği seç","button light");
      choose.type="button";choose.setAttribute("aria-pressed",String(activePlan===item.index));
      choose.addEventListener("click",()=>{
        activePlan=item.index;
        renderPlanOptions();labStage(3);
        container.querySelector("details[open] summary")?.focus();
      });
      if(activePlan!==item.index)detail.append(choose);
      if(activePlan===item.index){
        const key=activeGoal+"/"+item.index;
        const label=planElement("label","Ne gözlemledin? Sonuç tahmininle örtüştü mü?");
        const entry=document.createElement("textarea");entry.id="experimentObservation";entry.rows=3;entry.maxLength=350;
        entry.value=labDrafts[key]??observations[key]??"";entry.oninput=()=>labDrafts[key]=entry.value;entry.placeholder="Ne ölçtün veya ne fark ettin?";label.htmlFor=entry.id;
        const save=planElement("button","Gözlemi kaydet","button action");save.type="button";
        const status=planElement("p",observations[key]?"Gözlemin kayıtlı.":"","caption");status.setAttribute("role","status");
        save.addEventListener("click",()=>{
          const value=entry.value.trim();
          if(value.length<5){status.textContent="Ölçümünden veya gördüğün bir değişimden söz et.";return;}
          observations[key]=value;saveLocal("bahce.experiment.observations",observations);star("planner");
          status.textContent="Gözlemin kaydedildi. Deney raporunu PDF olarak indirebilirsin.";
          if(field.value.trim())status.textContent+=" Tahminin: "+field.value+" • Gözlemin: "+value;
        });
        detail.append(label,entry,save,status,labButton("Raporu indir (PDF)",()=>$("downloadPdf").click()));
      }
    }
    container.append(detail);
  }
}
function selectedPlan() { if(browse)return null;
  const goal=experimentLibrary[activeGoal];
  const candidate=goal.plans[activePlan] || goal.plans.find(matchesPlan);
  return candidate && matchesPlan(candidate) ? candidate : null;
}
function planPaperTasks() { if(browse)return ["Malzemelerim: "+([...supplies].join(", ")||"Henüz seçim yok"),...catalog.flatMap(([,g])=>g.plans.filter(matchesPlan).map(p=>p.title+" · "+p.items.join(", ")))];
  const goal=experimentLibrary[activeGoal],plan=selectedPlan();
  const observation=labDrafts[activeGoal+"/"+activePlan]??observations[activeGoal+"/"+activePlan];
  return plan?[goal.title,"Düzenek: "+plan.title,"Malzemeler: "+plan.items.join(", "),...(labNotes[activeGoal+"/"+activePlan]?["Tahminim: "+labNotes[activeGoal+"/"+activePlan]]:[]),...plan.steps,goal.rule,plan.question,...(observation?["Gözlemim: "+observation]:[])]:[goal.title,"Önce elindeki malzemeleri işaretleyerek uygun bir düzenek seç."];
}
function appendPlanPrint(page) { const notes=document.createElement("p");notes.textContent="Gözlemim: __________________________________________________";page.append(notes); }
function planContext(){if(browse)return {malzemeler:[...supplies],deneyler:planPaperTasks()};const goal=experimentLibrary[activeGoal];const plan=selectedPlan();return {tahmin:labNotes[activeGoal+"/"+activePlan],gözlem:observations[activeGoal+"/"+activePlan],hedef:goal.title,eldekiMalzemeler:[...supplies],karşılaştırmaKuralı:goal.rule,seçiliDüzenek:plan?.title||null,adımlar:plan?.steps||[]};}


function readableHeading(value){
 const small=new Set(["ve","veya","ile","ya","da","de","ki","için","göre"]);
 return value.split(/(\s+)/).map((part,index)=>{
   if (!/\p{L}/u.test(part) || (index>0 && small.has(part.toLocaleLowerCase("tr")))) return part;
   return part.replace(/^\p{L}/u,(letter)=>letter.toLocaleUpperCase("tr"));
 }).join("");
}
const fractionSteps=[
 {title:"1. Parçayı bul",body:"Dört eş dilimli bir pizzanın üç dilimini düşün. Payda 4, bütünün kaç eş parçaya bölündüğünü gösterir. Pay 3, kaç parçayı seçtiğini söyler.",short:"Dört eş dilimin üçü 3/4’tür. Pay seçilen, payda bütünün eş parçalarının sayısıdır."},
 {title:"2. Yüz eş parça üzerinden düşün",body:"4 × 25 = 100. Dört parçanın her birini 25 küçük parçaya ayır. Seçili üç büyük parçanın içinde 3 × 25 = 75 küçük parça olur. Bu yüzden 3/4 = 75/100.",short:"Payı ve paydayı 25 ile çarp: 3/4 = 75/100. Bütünün büyüklüğü değişmez."},
 {title:"3. Ondalık ve yüzde olarak oku",body:"75/100, 'yüzde yetmiş beş' diye okunur. Ondalık gösterimde 7 onda bir ve 5 yüzde bir vardır: 0,75. Yüzde işaretiyle %75 yazılır.",short:"75/100 değerini 0,75 veya %75 olarak yaz. Üçü de aynı miktarı gösterir."},
 {title:"4. Farklı bir yol dene",body:"Paydayı 100’e kolayca çeviremiyorsan payı paydaya böl. Örneğin 1 ÷ 8 = 0,125. Ondalık sayıyı yüzdeye çevirirken 100 ile çarp: 0,125 × 100 = 12,5. Sonuç %12,5’tir.",short:"1/8 = 1 ÷ 8 = 0,125; sonra 100 ile çarp: %12,5."}
];
function isFractionLesson(){return studyGrade==="5"&&studySubject==="matematik"&&lessonIndex===1;}
function renderFractionLesson(){
 const target=$("fractionLesson");
 target.hidden=!isFractionLesson();
 target.replaceChildren();
 if(target.hidden)return;
 const head=document.createElement("h4");head.textContent="Aynı miktarı üç biçimde göster";
 const grid=document.createElement("div");grid.className="fraction-hundred";grid.setAttribute("role","img");grid.setAttribute("aria-label","100 eş kareden 75’i boyalı");
 for(let i=0;i<100;i++){const cell=document.createElement("span");cell.className=i<75?"painted":"";grid.append(cell);}
 const equation=document.createElement("p");equation.className="fraction-equation";equation.textContent="3/4 = 75/100 = 0,75 = %75";
 const list=document.createElement("div");list.className="fraction-steps";
 for(const step of fractionSteps){
   const explanation=document.createElement("section"),title=document.createElement("h5"),p=document.createElement("p");
   title.textContent=step.title;p.textContent=step.body;explanation.append(title,p);list.append(explanation);
 }
 const quiz=document.createElement("fieldset");quiz.className="fraction-quiz";
 const legend=document.createElement("legend");legend.textContent="Kendini dene: 2/5 hangi yüzdeye eşittir?";
 const feedback=document.createElement("p");feedback.setAttribute("role","status");
 quiz.append(legend);
 for(const option of ["%20","%25","%40","%50"]){
   const button=document.createElement("button");button.type="button";button.textContent=option;button.className="button light";
   button.addEventListener("click",()=>{
     feedback.textContent=option==="%40"?"Doğru. 2/5 = 40/100 = 0,40 = %40. Payı ve paydayı 20 ile çarptın.":"Bir daha dene. 5’i 100 yapmak için hangi sayıyla çarpmalısın? Aynı işlemi paya da uygula.";
   });
   quiz.append(button);
 }
 quiz.append(feedback);
 target.append(head,grid,equation,list,quiz);
}


function lessonReviewKey(){return "bahce.lesson.studied."+studyGrade+"."+studySubject;}
function studiedLessons(){
  const value=readLocal(lessonReviewKey(),[]);
  return new Set(Array.isArray(value)?value:[]);
}
function updateLessonNav(){
  const indexList=[...$("courseTopics").querySelectorAll("[data-lesson]")].map(button=>Number(button.dataset.lesson));
  const position=indexList.indexOf(lessonIndex);
  $("previousLesson").disabled=position<=0;
  $("nextLesson").disabled=position<0||position>=indexList.length-1;
  const marked=studiedLessons();
  $("studyDone").textContent=marked.has(lessonIndex)?"Çalışıldı ✓":"Çalıştım";
  $("studyDone").setAttribute("aria-pressed",String(marked.has(lessonIndex)));
  $("studyStatus").textContent=marked.size+" / "+courseData[studyGrade][studySubject].length+" konu çalışıldı";
  for(const button of $("courseTopics").querySelectorAll("[data-lesson]")){
    const completed=marked.has(Number(button.dataset.lesson));
    button.dataset.read=String(completed);
    const title=courseData[studyGrade][studySubject][Number(button.dataset.lesson)].title;
    button.setAttribute("aria-label",title+(completed?", çalışıldı":""));
  }
}
function moveLesson(direction){
  const lessons=[...$("courseTopics").querySelectorAll("[data-lesson]")];
  const here=lessons.findIndex(button=>Number(button.dataset.lesson)===lessonIndex);
  lessons[here+direction]?.click();
}
$("previousLesson").addEventListener("click",()=>moveLesson(-1));
$("nextLesson").addEventListener("click",()=>moveLesson(1));
$("studyDone").addEventListener("click",()=>{
  const marked=studiedLessons();
  if(marked.has(lessonIndex))marked.delete(lessonIndex);else marked.add(lessonIndex);
  saveLocal(lessonReviewKey(),[...marked]);if(marked.has(lessonIndex))recordDaily("lesson");
  updateLessonNav();
});


const dotPics=[
 ["Üçgen","🔺",[[240,55],[382,265],[98,265]],"#ffafb9"],
 ["Uçurtma","🪁",[[240,42],[372,135],[240,272],[108,135]],"#ffcd3d"],
 ["Ev","🏠",[[240,40],[370,133],[370,278],[110,278],[110,133]],"#ffbc76"],
 ["Tekne","⛵",[[237,40],[350,183],[430,183],[358,269],[120,269],[50,183],[237,183]],"#8cdef4"],
 ["Kalp","💗",[[240,95],[310,40],[399,79],[389,160],[240,277],[91,160],[81,79],[170,40]],"#ff99bd"],
 ["Yıldız","⭐",[[240,34],[282,118],[388,118],[305,182],[337,280],[240,224],[143,280],[175,182],[92,118],[198,118]],"#ffde4c"]
];
let dotPic=0,dotCount=0,dotAnim=0,dotPointer=null;
const dotsCat=guideCat.cloneNode(true);$("dotsStage").append(dotsCat);dotsCat.hidden=true;
function endDots(){cancelAnimationFrame(dotAnim);dotAnim=0;dotsCat.hidden=true;$("dotDemo").textContent="▶ Pofik göstersin";dotPointer=null}
function paintDots(n=dotCount,tip=null){
 const [title,icon,pts,color]=dotPics[dotPic],done=n>=pts.length&&!tip;
 $("dotName").textContent=title;
 $("dotChoices").querySelectorAll("button").forEach((b,k)=>b.setAttribute("aria-pressed",k===dotPic));
 const svg=$("dotsMap");
 svg.innerHTML='<polygon points="'+pts.join(' ')+'" fill="'+(done?color:'none')+'" stroke="'+(done?'#166459':'#9fbad7')+'" stroke-dasharray="'+(done?'none':'5 9')+'" stroke-width="4" stroke-linejoin="round"/>';
 if(n&&!done)svg.innerHTML+='<polyline points="'+pts.slice(0,n).concat(tip?[tip]:[]).join(' ')+'" stroke="#00876d" stroke-width="7" fill="none" stroke-linecap="round" stroke-linejoin="round"/>';
 if(done)svg.innerHTML+=['<path d="M185 192q55 58 110 0" fill="none" stroke="#693653" stroke-width="7"/><circle cx="211" cy="159" r="7"/><circle cx="269" cy="159" r="7"/>','<path d="M240 42V272Q300 300 359 285M108 135H372" fill="none" stroke="#bd543a" stroke-width="5"/>','<path fill="#da6251" d="M240 40L370 133H110Z"/><path fill="#75574a" d="M214 278v-83h52v83"/><path fill="#defaff" d="M131 165h55v51h-55zM294 165h55v51h-55z"/>','<path fill="#ffaf4e" d="M237 40L350 183H237Z"/>','<ellipse cx="142" cy="97" rx="18" ry="10" fill="white"/>','<circle cx="220" cy="150" r="6"/><circle cx="260" cy="150" r="6"/><path d="M218 171q22 24 44 0" stroke="#623d20" stroke-width="5" fill="none"/>'][dotPic];
 $("dotButtons").replaceChildren(...pts.map(([x,y],i)=>{
 const b=gardenButton("",()=>takeDot(i));b.dataset.dot=i;b.style.left=x/4.8+"%";b.style.top=y/3.2+"%";b.className=i<n?"passed":i===n?"expected":"waiting";
 b.setAttribute("aria-label",i===n?"Parlayan nokta":i<n?"Birleştirildi":"Sıranı bekle");b.disabled=done||!!dotAnim;b.tabIndex=n===i?0:-1;return b;
 }));
 $("dotButtons").hidden=done;$("dotNext").hidden=!done||!!dotAnim;
 $("dotHint").textContent=dotAnim?"Pofik’i izle.":done?"⭐ "+title+" tamamlandı!":"Parlayan noktaya dokun.";
}
function takeDot(i){
 if(dotAnim||dotCount===dotPics[dotPic][2].length)return;
 if(i!==dotCount){$("dotHint").textContent="↻ Sarı ışığı bul.";return}
 const focus=$("dotButtons").contains(document.activeElement);
 dotCount++;paintDots();if(dotCount===dotPics[dotPic][2].length)recordDaily("dots");
 if(focus)($("dotButtons").children[dotCount]||$("dotNext")).focus({preventScroll:true});
 captureGarden();
}
function changeDot(i){hush();endDots();dotPic=i;dotCount=0;paintDots()}
dotPics.forEach(([title,icon],i)=>{const b=gardenButton(icon,()=>changeDot(i));b.setAttribute("aria-label",title);$("dotChoices").append(b)});
$("dotReset").onclick=()=>changeDot(dotPic);
$("dotNext").onclick=()=>changeDot((dotPic+1)%dotPics.length);
listenButton($("dotHear"),()=>dotCount===dotPics[dotPic][2].length?"Harika! Çizimi tamamladın.":dotPics[dotPic][0]+" çizelim. Sarı ışığa dokun. Sonra onu takip et.");
$("dotDemo").onclick=()=>{
 if(dotAnim){endDots();paintDots();return}
 const pts=dotPics[dotPic][2],t0=performance.now();let previous=-1;
 $("dotDemo").textContent="■ Durdur";dotsCat.hidden=false;
 function animate(t){
 const time=Math.max(0,t-t0)/950,i=Math.floor(time);
 if(i>pts.length){endDots();paintDots();return}
 const a=pts[i%pts.length],b=pts[(i+1)%pts.length],f=i===pts.length?0:Math.max(0,(time-i-.32)/.68);
 const tip=a.map((x,k)=>x+(b[k]-x)*f);
 if(previous!==i){paintDots(Math.min(i+1,pts.length),i===pts.length?null:tip);previous=i}
 const poly=$("dotsMap").querySelector("polyline");if(poly)poly.setAttribute("points",pts.slice(0,i+1).concat([tip]).join(" "));
 dotsCat.style.left=tip[0]/4.8+"%";dotsCat.style.top=tip[1]/3.2+"%";dotAnim=requestAnimationFrame(animate);
 }
 dotAnim=requestAnimationFrame(animate);
};
const ds=$("dotsStage");
function touchDot(e){
 const r=ds.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;
 const pt=dotPics[dotPic][2][dotCount];
 if(pt&&Math.hypot(x-pt[0]*r.width/480,y-pt[1]*r.height/320)<=Math.max(19,r.width*.05))takeDot(dotCount);
}
ds.onpointerdown=e=>{if(dotAnim||dotPointer!==null||e.button!==0)return;dotPointer=e.pointerId;ds.setPointerCapture(e.pointerId);if(e.target.tagName==="BUTTON")takeDot(Number(e.target.dataset.dot));else touchDot(e)};
ds.onpointermove=e=>{if(e.pointerId===dotPointer)touchDot(e)};
ds.onpointerup=ds.onpointercancel=ds.onlostpointercapture=e=>{if(e.pointerId===dotPointer)dotPointer=null};

const bodyGarden=document.body,chatBox=document.querySelector(".companion");

const gardenStore="bahce.resume.3";
let page="home",restoring=false,schoolStep=0,pairDeck=[],pairSolved=[],flips=[],pairClock;
const earlyChoices={dots:["✨","Noktaları birleştir"],color:["🎨","Boyama"],pairs:["🧩","Eşini bul"],pattern:["🌼","Örüntü"],nature:["🌱","Çimlenme"]};
const gameKeys=["math","words","bridge","lab","pendulum","color","pattern","nature"];
const gameIcons=["◕","Aa","🌉","📊","⏱","🎨","🌼","🌱"];
function gardenButton(title,fn,style=""){
 const b=document.createElement("button");b.type="button";b.textContent=title;b.className=style;b.onclick=fn;return b;
}
function gardenChat(open){
 chatBox.hidden=!open;$("floatCat").setAttribute("aria-expanded",String(open));
 $("floatCat").hidden=open;
 if(!open)hush();else {$("messages").scrollTop=$("messages").scrollHeight;$("closePof").focus({preventScroll:true})}
}
chatBox.id="pofikWindow";document.body.append(chatBox);
$("floatCat").prepend(guideCat.cloneNode(true));$("floatCat").onclick=()=>gardenChat(true);
$("closePof").onclick=()=>{gardenChat(false);$("floatCat").focus()};
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&!chatBox.hidden)gardenChat(false)});
gardenChat(false);
function specialChat(key,greeting){
 $("messages").replaceChildren();$("chatOpening").textContent=greeting;
 for(const m of histories[key])drawMessage(m.text,m.who)
}
function gardenPage(key){endDots();
 page=key;bodyGarden.dataset.page=key;
 const greeting={home:"Bugün ne öğrenmek istersin? Birlikte bir etkinlik seçebiliriz.",picker:"Sınıfını, dersini ve çalışmak istediğin konuyu seç."};
 if(greeting[key])specialChat(key,greeting[key]);
 for(const id of ["welcome","stepsView","littleRail","pairs","dots"])$(id).hidden=true;
 $("schoolTrail").hidden=true;
 document.querySelectorAll(".shelf-bar [data-jump]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.jump===key)));
 if(key!=="home"&&key!=="picker")saveLocal("garden.lastArea",key);
}
function topGarden(){window.scrollTo(0,0)}
function goHome(){
 captureGarden();hush();if(demoFrame)finishCoach();
 gardenPage("home");$("welcome").hidden=false;gardenChat(false);renderDaily();resumeLabel();topGarden();
}
function gardenWorld(key,early=false){
 if(early&&!earlyChoices[key])early=false;
 if(key==="dots"){
  switchWorld("pattern");gardenPage("early");$("dots").hidden=false;paintDots();specialChat("dots","Parlayan noktaya dokun. Sonra ışığı takip et!");
 }else if(key==="pairs"){
  switchWorld("pattern");gardenPage("early");$("pairs").hidden=false;
  if(!pairDeck.length)shuffleGarden();specialChat("pairs","İki kart aç. Aynı resmi bulabilir misin?");
 }else{
  switchWorld(key);gardenPage(early?"early":key==="planner"?"planner":"games");
 }
 if(early){
  $("littleRail").hidden=false;
  $("littleRail").replaceChildren(...Object.entries(earlyChoices).map(([id,[icon,text]])=>{
   const b=gardenButton(icon,()=>gardenWorld(id,true));b.title=text;b.setAttribute("aria-label",text);b.setAttribute("aria-pressed",id===key);return b;
  }));
 }
 document.querySelectorAll("[data-game-shortcut]").forEach(b=>b.setAttribute("aria-pressed",b.dataset.gameShortcut===key));if(key==="planner")labStage(1);
 topGarden();
}
function gardenPrimary(mode){
 if(mode&&writingContent[mode]){writingMode=mode;resetInk()}
 switchShelf("primary");gardenPage("primary");topGarden();
}
function gardenStudy(){
 $("topicFilter").value="";switchShelf("study");gardenPage("study");$("schoolTrail").hidden=false;setTrail($("schoolTrail"),3);topGarden();
}
function setTrail(el,depth){
 el.replaceChildren();const trail=["Sınıf seç",studyGrade+". sınıf",labelSubject()];
 trail.slice(0,depth).forEach((name,i)=>el.append(gardenButton(name+"  ›",()=>pickStudy(i))));
}
function pickStudy(n){
 $("bioShelf").hidden=!(n===2&&studySubject==="fen");
 hush();gardenPage("picker");$("stepsView").hidden=false;schoolStep=n;setTrail($("crumbs"),n===3?2:n);
 $("stepName").textContent=["Kaçıncı sınıftasın?","Hangi dersi çalışalım?","Bir konu seç","Doğa Sineması"][n];
 const host=$("stepChoices");host.replaceChildren();
 host.hidden=n===3;
 $("filmGallery").hidden=n!==3;
 if(n===3)specialChat("picker","Doğa Sineması’nda bir film seç. Sahneleri tekrar izleyip sondaki soruyu yanıtlayabilirsin.");
 function option(icon,label,action,done=false){
 const b=gardenButton("",action);const sym=document.createElement("span");sym.textContent=icon;b.append(sym,document.createTextNode(label+(done?"  ✓":"")));host.append(b);
 }
 if(n===0)for(const k of ["5","6","7","8"])option(k,k+". sınıf",()=>{studyGrade=k;saveLocal("bahce.course.grade",k);pickStudy(1)});
 if(n===1)for(const [k,v] of Object.entries(subjects))option(v.symbol,studyGrade==="8"&&k==="sosyal"?"İnkılap Tarihi":v.label,()=>{studySubject=k;saveLocal("bahce.course.subject",k);pickStudy(2)});
 if(n===1)option("🎬","Doğa Sineması",()=>pickStudy(3));
 if(n===2)courseData[studyGrade][studySubject].forEach((t,i)=>option(i+1,readableHeading(t.title),()=>{lessonIndex=i;gardenStudy()},studiedLessons().has(i)));
 topGarden();$("stepName").focus({preventScroll:true});
}
function jumpGarden(k){
 captureGarden();
 if(k==="home")return goHome();
 if(k==="primary")return gardenPrimary();
 if(k==="early")return gardenWorld("dots",true);
 if(k==="study")return pickStudy(0);
 if(k==="planner"){browse=true;activePlan=null;return gardenWorld("planner")}
 gardenWorld("math");
}
document.querySelectorAll("[data-jump]").forEach(b=>b.onclick=()=>jumpGarden(b.dataset.jump));
function shuffleGarden(){
 clearTimeout(pairClock);pairDeck=["🐳","🍓","🌻","🐸","🐳","🍓","🌻","🐸"];
 for(let i=7;i>0;i--){const j=Math.floor(Math.random()*(i+1));[pairDeck[i],pairDeck[j]]=[pairDeck[j],pairDeck[i]]}
 pairSolved=[];flips=[];$("pairNote").textContent="";paintPairs();
}
function paintPairs(){
 $("pairGrid").replaceChildren(...pairDeck.map((icon,i)=>{
 const done=pairSolved.includes(i),shown=done||flips.includes(i);
 const b=gardenButton(shown?icon:"?",()=>{
 if(flips.length>=2||shown)return;
 flips.push(i);paintPairs();
 if(flips.length===2){
 if(pairDeck[flips[0]]===pairDeck[flips[1]]){
 pairSolved.push(...flips);flips=[];paintPairs();$("pairNote").textContent=pairSolved.length===8?"🌟 🌟 🌟":"✓";
 if(pairSolved.length===8)recordDaily("pairs");
 }else{ $("pairNote").textContent="↻";pairClock=setTimeout(()=>{flips=[];paintPairs();$("pairNote").textContent=""},950)}
 }
 },done?"pairYes":"");
 b.setAttribute("aria-label",shown?icon:(i+1)+". kartı aç");b.disabled=done;return b;
 }));
}
$("shufflePairs").onclick=shuffleGarden;listenButton($("hearPairs"),()=>pairSolved.length===8?"Tebrikler, tüm eşleri buldun!":"İki karta dokun. Aynı resimleri bulunca kartlar açık kalacak.");
const customTasks={
 early:[["dots","Noktaları birleştir"],["color","Altı parçayı boya"],["pairs","Dört çifti bul"],["pattern","Üç örüntüyü tamamla"],["nature","Bitkinin büyümesini sırala"]],
 primary:[["trace","Bir çizgiyi tamamla"],["letter","Bir harfin iki biçimini yaz"],["word","Bir sözcük yaz"],["words","Anlam oyununu bitir"]],
 study:[["lesson","Bir konu çalış"],["math","Kesirleri eşleştir"],["lab","İki deney dosyasını çöz"],["pendulum","Sarkaç deneyini tamamla"]],
 planner:[["planner","Bir deney yap ve gözlemini kaydet"],["bridge","Kâğıt köprüleri karşılaştır"],["pendulum","Sarkacın hareketini incele"],["lab","İki deney dosyasını çöz"]],
 games:[["math","Kesirleri eşleştir"],["words","Anlam oyununu bitir"],["pattern","Üç örüntüyü tamamla"],["color","Altı parçayı boya"],["pairs","Dört çifti bul"]]
};
function targetsForDay(date){
 const stored=readLocal("garden.day",null);
 if(stored?.date===date&&stored.rows?.length===3)return stored.rows;
 const last=readLocal(gardenStore,null),area=last?.page||readLocal("garden.lastArea","games");
 const choices=customTasks[area]||customTasks.games;
 const prior=readLocal("bahce.daily.v1",{}),recent=prior.date!==date?prior.done||[]:[];
 const rotate=Number(date.slice(-2))%choices.length;
 const rows=[...choices.slice(rotate),...choices.slice(0,rotate)].sort((a,b)=>Number(recent.includes(a[0]))-Number(recent.includes(b[0])));
 const preferred=last?.mode==="line"?"trace":last?.mode||last?.game||(area==="study"?"lesson":"");
 const picked=rows.find(r=>r[0]===preferred);
 const result=(picked?[picked,...rows.filter(r=>r!==picked)]:rows).slice(0,3);
 if(last)saveLocal("garden.day",{date,rows:result});
 return result;
}
function openTask(key){
 captureGarden();
 if(key==="lesson")return pickStudy(0);
 if(["trace","letter","word"].includes(key))return gardenPrimary(key==="trace"?"line":key);
 gardenWorld(key,key==="dots"||key==="pairs"||!!earlyChoices[key]&&page==="early");
}
function labStage(n){
 $("labRoute").querySelectorAll("button").forEach((b,i)=>{b.setAttribute("aria-current",i+1===n?"step":"false");b.disabled=i===2&&!(!browse&&selectedPlan())});
}
$("labMaterials").onclick=()=>{labStage(1);labJump("labBench")};
$("labList").onclick=()=>{labJump("experimentPlans");labStage(2)};
$("labApply").onclick=()=>{labStage(3);const d=$("experimentObservation")?.closest("details");if(d){d.open=true;d.scrollIntoView({block:"start"})}};
function captureGarden(){
 if(restoring||page==="home"||page==="picker")return;
 const s={page},game=!$("dots").hidden?"dots":!$("pairs").hidden?"pairs":current;
 if(page==="study"){
  Object.assign(s,{grade:studyGrade,subject:studySubject,index:lessonIndex,title:studyGrade+". sınıf · "+labelSubject()+" · "+readableHeading(courseData[studyGrade][studySubject][lessonIndex].title)});
 }else if(page==="primary"){
  const title=writingContent[writingMode].title+" · "+(writingMode==="letter"?traceChoice:writingMode==="word"?writingWords[textChoice]:writingMode==="sentence"?String(pictureChoice+1):lineLabels[traceChoice]);
  Object.assign(s,{mode:writingMode,traceChoice,textChoice,pictureChoice,entryMode,wordStep,ink,wordInk,title});
 }else{
  Object.assign(s,{game,title:game==="dots"?"Noktaları birleştir · "+dotPics[dotPic][0]:game==="pairs"?"Eşini bul":worlds[game].title});
  if(game==="planner")Object.assign(s,{activeGoal,activePlan,browse,title:browse?"Deney Masası":experimentLibrary[activeGoal].short,notes:labDrafts});
  if(game==="color")Object.assign(s,{sketch,title:"Boyama · "+document.querySelector('[data-sketch="'+sketch+'"]').getAttribute("aria-label")});
  if(game==="dots")Object.assign(s,{dotPic,dotCount});
  if(game==="pairs")Object.assign(s,{pairDeck,pairSolved});
  if(game==="nature")s.natureIndex=natureIndex;
  if(game==="pattern")Object.assign(s,{patternCorrect,patternIndex});
  if(game==="words")Object.assign(s,{step,wordsFinished});
  if(game==="math")Object.assign(s,{activeFraction,cells:[...mathPlot.children].map(b=>b.getAttribute("aria-pressed")==="true")});
  if(game==="bridge")s.bridge=bridge;
  if(game==="lab")Object.assign(s,{labCase,solved:[...solvedCases]});
 }
 saveLocal(gardenStore,s);
 if(!readLocal("garden.day",null)||readLocal("garden.day",{}).date!==today())renderDaily();
}
function resumeLabel(){
 const s=readLocal(gardenStore,null);$("resumeGarden").hidden=!s;$("resumeName").textContent=s?.title||"";
}
function resumeGarden(){
 const s=readLocal(gardenStore,null);if(!s)return;
 restoring=true;
 try{
 if(s.page==="study"){studyGrade=s.grade;studySubject=s.subject;lessonIndex=s.index;gardenStudy()}
 else if(s.page==="primary"){
  writingMode=s.mode;traceChoice=s.traceChoice;textChoice=s.textChoice;pictureChoice=s.pictureChoice;entryMode=s.entryMode;
  gardenPrimary();ink=s.ink||[];wordStep=s.wordStep||0;wordInk=s.wordInk||[];
  if(["line","letter"].includes(writingMode))drawWriting(writingCanvas.getContext("2d"));else wordUI();
 }else{
 if(s.game==="planner"){browse=s.browse;activeGoal=s.activeGoal;activePlan=s.activePlan;Object.assign(labDrafts,s.notes)}
 gardenWorld(s.game,s.page==="early");
 switch(s.game){
 case "color":document.querySelector('[data-sketch="'+s.sketch+'"]').click();break;
 case "dots":dotPic=s.dotPic;dotCount=s.dotCount;paintDots();break;
 case "pairs":clearTimeout(pairClock);pairDeck=s.pairDeck;pairSolved=s.pairSolved;flips=[];paintPairs();break;
 case "nature":natureIndex=s.natureIndex;renderNature();$("natureStatus").textContent=["İlk hangi aşama gelir?","Şimdi hangi bölüm belirir?","Toprağın üstüne hangi bölüm çıkar?","Günlük tamamlandı."][natureIndex];break;
 case "pattern":patternIndex=s.patternIndex;patternCorrect=s.patternCorrect;renderPattern();break;
 case "words":step=s.step;wordsFinished=s.wordsFinished;renderWords();break;
 case "math":showFraction(s.activeFraction);s.cells.forEach((v,i)=>{if(v)mathPlot.children[i].click()});break;
 case "bridge":bridge=s.bridge;renderBridge();break;
 case "lab":labCase=s.labCase;s.solved.forEach(x=>solvedCases.add(x));renderLab();break;
 case "planner":if(!browse&&selectedPlan())requestAnimationFrame(()=>{if(page==="planner"){labStage(3);labJump("experimentPlans")}});break;
 }
 }
 }finally{restoring=false}
}
$("resumeGarden").onclick=resumeGarden;
for(const type of ["click","input","pointerup"])document.addEventListener(type,()=>queueMicrotask(captureGarden));
window.addEventListener("pagehide",captureGarden);
document.querySelectorAll("[data-sketch]").forEach(b=>{b.setAttribute("aria-label",b.textContent);b.dataset.pic=({bear:"🐻",dino:"🦕",rabbit:"🐰",owl:"🦉",fish:"🐟"})[b.dataset.sketch]});
document.querySelectorAll("[data-growth]").forEach(b=>b.dataset.pic=growth.find(g=>g.key===b.dataset.growth).icon);
document.querySelectorAll("[data-plant]").forEach(b=>b.dataset.pic=patternIcons[b.dataset.plant]);
document.querySelectorAll("[data-writing]").forEach((b,i)=>{b.dataset.pic=["〰","Aa","✎","▤"][i]});
for(const [id,pic] of Object.entries({undoPaint:"↶",savePaint:"⇩",resetNature:"↻",patternNext:"➜"}))$(id).dataset.pic=pic;

renderBridge();
renderWords();
renderPattern(4);
renderNature();
renderDaily();
renderTrialLog();
switchWorld("pendulum");
switchShelf("study");
$("gamesList").replaceChildren(...gameKeys.map((key,i)=>{const b=gardenButton(gameIcons[i]+"  "+worlds[key].title,()=>gardenWorld(key));b.dataset.gameShortcut=key;return b}));
goHome();

// Doğa Sineması
{
 const films=[
 {file:"fasulye.webm",name:"Fasulyenin İlk Günleri",steps:[
 ["Tohum","Fasulye tohumu su alıp şişer. Çimlenmek için oksijen ve uygun sıcaklık da gerekir."],
 ["Kök","Önce kök çıkar. Kök, bitkiyi toprağa bağlar ve topraktan su ile mineral alır."],
 ["Filiz","Filiz toprağı aşar. Bu sırada büyümek için tohumda depolanan besinleri kullanır."],
 ["Yaprak","İlk yapraklar açılır. Yapraklardaki klorofil, güneş ışığının enerjisini yakalar."],
 ["Fotosentez","Yapraklar ışık enerjisiyle su ve karbondioksitten besin üretir. Bu sırada oksijen açığa çıkar."]],
 question:"Fasulye, yaprakları açılmadan önce besinini nereden sağlar?",answers:["Tohumdaki depodan","Güneş ışığından"],correct:0,why:"Tohumdaki çenekler, filizin ilk günlerinde kullanacağı besini depolar."},
 {file:"kelebek.webm",name:"Tırtıldan Kelebeğe",steps:[
 ["Yumurta","Dişi kelebek, yumurtalarını tırtılların beslenebileceği bir bitkiye bırakır."],
 ["Tırtıl","Yumurtadan çıkan tırtıl kelebeğin larvasıdır. Yaprak yer, büyür ve birkaç kez deri değiştirir."],
 ["Pupa","Tırtıl bir dala tutunur. Son kez deri değiştirdiğinde pupa evresi başlar."],
 ["Başkalaşım","Pupa dışarıdan hareketsiz görünür. İçeride ise kanatlar ve diğer yetişkin yapıları gelişir."],
 ["Kelebek","Yetişkin kelebek kanatlarını açar. Kanatları kuruyup sertleşince uçabilir. Dişiler yumurta bırakınca döngü yeniden başlar."]],
 question:"Tırtılın ardından hangi evre gelir?",answers:["Yumurta","Pupa"],correct:1,why:"Sıra yumurta, tırtıl, pupa ve yetişkin kelebek şeklindedir."}
,{file:"su.webm",name:"Bir Damlanın Yolculuğu",steps:[
 ["Güneş","Güneş, göldeki suyu ısıtır. Su yüzeyindeki bazı moleküller havaya karışır."],
 ["Buharlaşma","Sıvı su, görünmeyen su buharına dönüşür. Beyaz oklar yükselen nemli havayı gösteriyor."],
 ["Bulut","Hava yükselirken soğur. Su buharı küçük damlacıklara yoğunlaşır. Rüzgâr bulutu taşır."],
 ["Yağmur","Buluttaki damlacıklar birleşip büyür. Yeterince ağırlaşan damlalar yağmur olarak yere düşer."],
 ["Akış","Suyun bir kısmı toprağa sızar. Bir kısmı yüzeyden akıp göle ulaşır. Döngü sürer."]],
 question:"Bulutun görünmesini sağlayan nedir?",answers:["Görünmeyen su buharı","Minik su damlacıkları veya buz kristalleri"],correct:1,why:"Damlacıklar ve buz kristalleri ışığı saçar. Bu sayede bulutu görürüz."},
 {file:"ari.webm",name:"Arının Çiçekler Arasındaki Yolculuğu",steps:[
 ["Ziyaret","Bir bal arısı çiçeğe konuyor. Çiçekler arılara nektar ve polen sağlayabilir."],
 ["Polen","Sarı tanecikleri izleyelim. Çiçeğin erkek organlarında üretilen polenler arının tüylerine yapışır."],
 ["Taşıma","Arı aynı türden başka bir çiçeğe uçuyor. Polenlerin bir kısmı da onunla yolculuk ediyor."],
 ["Tozlaşma","Bazı polenler ikinci çiçeğin dişi organının tepeciğine ulaşır. Bu olaya tozlaşma denir."],
 ["Tohum","Uygun koşullarda tozlaşmanın ardından döllenme gerçekleşebilir. Ardından tohum gelişir."]],
 question:"İkinci çiçeğin tepeciğine ulaşan sarı tanecikler nedir?",answers:["Polen","Tohum"],correct:0,why:"Arı poleni taşır. Tohum daha sonra gelişir."},
 {file:"gece.webm",name:"Gece ve Gündüz Nasıl Oluşur?",steps:[
 ["Güneş","Dünya’ya Kuzey Kutbu üzerinden bakıyoruz. Soldaki Güneş, Dünya’nın kendisine dönük yarısını aydınlatır."],
 ["Gece","Kırmızı nokta bir şehri temsil ediyor. Şehir karanlık taraftayken orada gece yaşanır."],
 ["Dönüş","Dünya kendi ekseni etrafında döner. Şehrin tekrar aydınlık tarafa geçtiğini görüyor musun?"],
 ["Gün batımı","Kırmızı nokta karanlık tarafa geçerken şehirde Güneş batar. Diğer tarafta gündüz sürer."],
 ["Bir gün","İki öğle vakti arasında yaklaşık 24 saat geçer. Modelimizde bu süreyi 20 saniyeye sığdırdık."]],
 question:"Gece ile gündüzün birbirini izlemesini ne sağlar?",answers:["Dünya’nın kendi ekseni etrafında dönmesi","Bulutların hareketi"],correct:0,why:"Dünya döndükçe yaşadığımız yer sırayla aydınlık ve karanlık tarafta kalır."},
 {file:"ses.webm",name:"Ses Havada Nasıl Yayılır?",steps:[
 ["Titreşim","Hoparlörün yüzeyi ileri geri titreşir. Yakınındaki hava taneciklerini sırayla sıkıştırır ve seyrekleştirir."],
 ["Tanecik","Sarı noktaya bak. Tanecik kendi konumunun çevresinde ileri geri hareket ediyor."],
 ["Dalga","Sıkışma ve seyrekleşmeler hava boyunca ilerler. Sağdaki zar da ses dalgasıyla titreşir."],
 ["Genlik","Hoparlör daha geniş hareket ediyor. Aynı koşullarda daha büyük genlik, daha güçlü bir ses demektir."],
 ["Frekans","Şimdi titreşimler daha sık. Bir saniyedeki titreşim sayısı arttıkça ses daha ince duyulur."]],
 question:"Sarı tanecik neden sağdaki zara kadar gitmedi?",answers:["Ses hiç ilerlemediği için","Tanecik bulunduğu yerde titreştiği için"],correct:1,why:"Havada ilerleyen ses dalgasıdır. Tanecikler denge konumlarının çevresinde titreşir."},
 {file:"deniz.webm",name:"Okyanusun Derinliklerine Dalış",steps:[
 ["Yüzey","Yüzeye yakın sularda güneş ışığı bol. Burada mikroskobik algler fotosentezle besin üretir."],
 ["Dalış","Daha derine iniyoruz. Su, ışığın bir kısmını soğurur. Derinlik arttıkça çevremiz kararıyor."],
 ["Alacakaranlık","Bu derinlikte az ışık var. Denizanası gibi bazı canlılar burada başka canlılarla beslenir."],
 ["Karanlık","Çok derinlerde güneş ışığı yok denecek kadar azdır. Bazı canlılar kendi ışıklarını üretir."],
 ["Işıklı avcı","Bu fener balığının başındaki ışıklı yapı, küçük avları ağzına yaklaştırmaya yardım eder."]],
 question:"Fener balığının ışığı ne işe yarayabilir?",answers:["Avını yakına çekmeye","Deniz suyunu ısıtmaya"],correct:0,why:"Karanlıkta parlayan uç, küçük canlıların dikkatini çekebilir."}
 ];
 const box=$("bioBox"),v=$("bioVideo"),voice=$("bioVoice"),tabs=$("bioTabs");
 let film,scene=-1;
 function speakScene(){
   if(voice.checked&&!v.paused&&scene>=0)narrate(film.steps[scene][1]);
 }
 function sync(){
   const i=Math.min(4,Math.floor(v.currentTime/8));
   if(!film||scene===i)return;
   scene=i;
   $("bioCaption").textContent=film.steps[i][1];
   Array.from(tabs.children).forEach((b,j)=>b.setAttribute("aria-current",String(i===j)));
   if(!v.seeking)speakScene();
 }
 function button(name,run){
   const b=document.createElement("button");b.type="button";b.textContent=name;b.onclick=run;return b;
 }
 function playFilm(){
   v.play().catch(error=>{
     if(box.open && error.name==="NotAllowedError")
       $("bioCaption").textContent="Filmi başlatmak için oynat düğmesine dokun.";
   });
 }
 function openFilm(f){
   hush();film=f;scene=-1;
   $("bioTitle").textContent=f.name;
   $("bioQuiz").hidden=true;
   $("bioAnswer").textContent="";
   $("bioQuestion").textContent=f.question;
   $("bioOptions").replaceChildren(...f.answers.map((a,i)=>button(a,()=>{
     const result=i===f.correct?"✓ Doğru! "+f.why:"Tekrar düşün. "+f.why;
     $("bioAnswer").textContent=result;
     if(voice.checked)narrate(result);
   })));
   tabs.replaceChildren(...f.steps.map(([label],i)=>button(label,()=>{
     hush();v.currentTime=i*8;sync();playFilm();
   })));
   v.src=f.file;sync();box.showModal();box.scrollTop=0;
   playFilm();
 }
 v.ontimeupdate=sync;
 v.onseeked=()=>{sync();speakScene()};
 v.onplaying=()=>{if(film&&scene>=0)$("bioCaption").textContent=film.steps[scene][1];speakScene()};
 v.onpause=hush;
 v.onseeking=hush;
 v.onended=()=>{if(box.open){$("bioQuiz").hidden=false;$("bioQuiz").scrollIntoView({block:"nearest"});if(voice.checked)narrate(film.question)}};
 v.onerror=()=>{$("bioCaption").textContent="Film yüklenemedi. Okul Bahçesi’nin çevrim dışı sürümünü açmayı dene."};
 voice.onchange=()=>voice.checked?speakScene():hush();
 $("bioClose").onclick=()=>box.close();
 box.onclose=()=>{v.pause();hush()};

 const posters=["data:image/jpeg;base64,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", "data:image/jpeg;base64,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", "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAUEBAQEAwUEBAQGBQUGCA0ICAcHCBALDAkNExAUExIQEhIUFx0ZFBYcFhISGiMaHB4fISEhFBkkJyQgJh0gISD/2wBDAQUGBggHCA8ICA8gFRIVICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICD/wAARCADYAYADASIAAhEBAxEB/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/8QAHwEAAwEBAQEBAQEBAQAAAAAAAAECAwQFBgcICQoL/8QAtREAAgECBAQDBAcFBAQAAQJ3AAECAxEEBSExBhJBUQdhcRMiMoEIFEKRobHBCSMzUvAVYnLRChYkNOEl8RcYGRomJygpKjU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6goOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna4uPk5ebn6Onq8vP09fb3+Pn6/9oADAMBAAIRAxEAPwD0sg46UmD6VNto219rdH5xZkOD6UYPpU22rNvbJPDIAx80cqPWuXFYulhKXtqr91Wv5Xdrvy7nRh8NUxE/Z09/8iiEdjhVJPoBSVfsm8q9QtwOhzUVzEovZACCC1YrGP628M46cqkn82mvyNHhl9XVZPXms18rr9SttOM4pMVqaiR5qRrjCKBxUBtWW2E7EAE8KeprLCZnTrYelXq+46my332/DU0xGAnTrVKVP3uTd/n+JSxRip8CjAr1bnn2IMUYqfAowKLhYgxRip8CjAouFiDFGKnwKMCi4WIMUYqfAowKLhYgxRip8CjAouFiDFGKnwKMCi4WIMUYqfAowKLhYgxRip8CjAouFiDFGKnwKMCi4WIMUYqfAo2ii4WIMUYrTh0y4lwSuxT3arsWjwrgyuXPoOBWUq0Y9Trp4OrPpZHP4NKFYnABJrqVsbRf+XdD9Rmp0jijGI41X6CsniV0R1LLZdZHJ/Z7gjPkv/3yaPs1x/zwk/75NddRU/WX2Nf7Nj/Mce0Mq/eiYfUUzB9K7Oo5IIZf9ZErfUUfWu6JeW/yyOQwaMV00mmWjrgIUPqpqhLo8yk+U6uvvwa1jiIs5Z4GrDZX9DIxRirUttPCcSRlaiwa2Uk9jjlBxdpIixRipcGjBp3JsRYoxUuDRg0XCxFijFS4NGDRcLEmKMVJj2pUjDuFJ257muedSMIuUtkbxhKTUVuyS2it5QyOxWQ/dPanQ210t+IoRmQenTFLJYyJGXDKyjng10Oj2whsllbmSX5iT1x2FfEZjnFKjSqYihVVSM/d5GrpO33pW3TW/Y+qweXVKk4UatPklHXmXVfk3fZ9iKHQoOZLpzK7ckD5RUr6Jp7LgRFD6hjWlRX51WzHF1ZXlUfydkvRLRH2VPB0KatGC+6/33OUv9Jksx5qHzYvXHI+tUp5pbqQfLwOAq127KGUqwyDwQa5C6iew1F0jONvKk+hr6DJs7rfWYU8T78tVByesW+l+z2vuvQ8vMcrpzoTnR9xKzkl1S627rfs/Ury2jwQq8hAJ/h71Bipys877yrOT3xUeMHBFfqODnUUOSvUUp9baW8rb/N6s+AxMIOXNRg4x6X6/wBeQzFGKkwvpRhfSu3mOTlI8UYqTC+lGF9KOYOUjxRipML6UYX0o5g5SPFGKkwvpRhfSjmDlI8UYqTC+lGF9KOYOUjxRipML6UYX0o5g5SPFGKkwvpRhfSjmDlI8UYqTC+lGF9KOYOUjxRipML6VPa2puZdo4UcsaTnZXKjTcnaJHbWctyxCcKOrGti30+C3O7Bd/VqsRosShI12qOwp+TXHUqyeh7tHCQp6vVi5pKKKwO0KKKKACiiigAooooAKKKKAEIVhhgGHoazbnS0YF7c7W/unoa06KuM3HYyqUoVFaaOWZCrFWBBHUGkxW7fWqzx71H7xfTvWNsruhU5keDXw7pSt0I8UYqTZRsrTmOflI8UYqTZRso5g5SXHtQFJPAp+KfGSjhh1Fcs5zUW4K76G8YJyXM9BnlShSxRgo611tkVawgK9Ng/lXMNLLL8mc57CtTR7wKpspThlPyZ7j0r824nhiZUqVTEct03pG+l7Wvf0ep9zkToqdSFG+qW/le9reqNrtSUvakr4Nn1DCuX1wg6ngdQoBrori4itoWllbCj9a5J5Wubt53HLHNdWApTr42jSp78yf3O7FVnGjhataeyi183oiYXc2wKGCgDHAqsVyxJ6mrglgZcSQjjutVyB2r9ky2EIOaWH9k/+3dfmnr8z8wx0pSUb1vaL56fJke2jbT8GjBr2uY8ywzbRtp+DRg0cwWGbaNtPwaMGjmCwzbRtp+DRg0cwWGbaNtPwaMGjmCwzbRtp+DRg0cwWGbaNtPwaMGjmCwzbRtp+DRg0cwWGba1rCMJbbscsc1mYNbFsQbZMelZVJXR3YKK52yaiiiuY9gKKKKACiiigAooooAKKKKACiiigAooooAKxr2MJdNgYB5rZrLvyDcAegrWm7M4sZFOndlLbRtp+KMV1cx4/KM20bafijFHMHKSlOKTYRzUtGKxubco5HEcXyL8/rUJhkly46jnIqSpPMxEEUY9a+exeAik40aSk6r95vWy3d9b6bJLZ2PZw+LndSnPlVNe6l329PVvoLDrF5AAsqCZR36GpX8QSlcJaAH1LZ/pUUaAxOxH0psUaF8Edq+KxXD1BOvOjVko0t1ZPpfR3W1+p9TQzmbVKNaknKe2rXW2qs9yvLJd30oaZiR2GOB+FPhVYsh0yDxUoJjlyB0NE21n3r36ivfwGTYfCT9iouSqR+PW91rbT4Vs13eh5ONzStioe0uo8j+Dp667+YySOMH5DkH9Kj2VJijFfX0KcqVNQlJya6vd+p8xWanNyjG1+iI9tG2pMUYrcy5SPbRtqTFGKA5SPbRtqTFGKA5SPbRtqTFGKA5SPbRtqTFGKA5SPbRtqTFGKA5SPbRtqTFGKA5SPbRtqTFGKA5SPbVuyYqxjJ4PIqDFA4ORwaT1NKbcJcxq0VDDNvADH5v51NWLVj2YyUldBRRRSKCiq11f2dlJbR3U6xvcyeVED/G3pVmnYV0FFFFIYUUUUAFFFFABRRTXZUUsx4oE3bcVmCIWJ4HNZEmZZDIeppLXVrXWbQXNjLvtyxUHBGSDg9akxjitUnF2Z5teoqmi2I9lGwVJijFaXOXlI9go2CpMUYouHKPx7UmKn2ijaPSsOY05SDFGKn2j0o2j0o5g5SIEhSueDSKSDmpdo9KNo9KxcINNWWu/n6mqlLR3228iI8kk0mDU20elG0elaRtFJLYmXvO7Ivwo/Cpdo9KNo9KrmFykX4UfhUu0elG0elHMHKRfhR+FS7R6UbR6UcwcpF+FH4VLtHpRtHpRzBykX4UfhUu0elG0elHMHKRfhR+FS7R6UbR6UcwcpF+FH4VLtHpRtHpRzBykX4UfhUu0elG0elHMHKRfhR+FS7R6UbR6UcwcpF+FH4VLtHpRtHpS5g5SKsLxjqV3a+Hfs9nM8d1eTR20TocMpJ5wfoD+ddFtHpUctrBMYzNCkhjYOm5QdrDoR6GrhNRkmwalZqLsXIWXykTeWIABLdTUtch40vJbLwpcLbuUuLllt4ipwdzEDj8M10Fqj21pDAZWcxoFLMclsDrzScfdUu51RxOvK0Zepade33jfRrkw50+xjllMm4cyMMAY6+hrYv8AUrLTRbm8m8v7RMsEfyk7nboOKkExIBGGB7isTU9Lv9Y8V6CYYPMtLR5J5ADyXwAnH1/rVqSlZTdkl/wSvaRV3Ddv/JHRGil14Hw7p9td3/zfaLiO2SOL5mLucAenrWq+gX6RM4EbkDO1W5P6Vx+2p2UubRnbyNtrsca+sXDeNY9DhjQwraG4mc53A7sKB/nvW5WXBplvaa7far+8NzdBEcOeECjGAO1UbrW7seNLDRbVYzC0Dz3BIJIHRcHtzXZZTdodEcaqqN+d9Toq5PwjJJe3uvaxI7bLi8MUYJOAsY2jH+e1dIZXJ4IAqEr6HjripjNKLj3JnVTkmuhO1ygJVfmYdRWbqrXk2mXS2gBuTEwiBOBuxx+tYXhyOS58QeINWkRgHuBbR7hj5YxjI/OujE0LXJthMnnqu8x7huC+uPSnKPJK25zSquqtdDN8P6a2k+HrLT3AEkUfz4OfmPJ/UmtPn0qTbRtqJTcm5PqSopKxH+FH4VJto20rhykf4UfhUm2jbRcOUlxRtp+B6UYHpWVzSwzbRtp+B6UYHpRcLDNtG2n4HpRgelFwsM20bafgelGB6UXCwzbRtp+B6UYHpRcLDNtG2n4HpRgelFwsM20bafgelGB6UXCwzbRtp+B6UYHpRcLDNtG2n4HpRgelFwsM20bafgelGB6UXCwzbRtp+B6UYHpRcLDNtG2n4HpRgelFwsM20bafgelGB6UXCwzbRtp+B6UYHpRcLEbbVUsxwAMkntWH4X1O71nRP7Ru0RRLNJ5IVcfuw2Bn34Nbk9vHc20tvKD5cqFGwcHBGDzUNhYW+madBY2oKwQLtXccnHuatSSi11J5XzeRI8SSACRFcAhgGGcEdDWF4ynlt/CF/wCQjPLKohUKMn5yF/kTT/B13qGt2FxfTO0yXF1J9mUKBiMHAHH0Nek6b4dSMrNfYdu0Y6D6+tZ1q8cLP39WuhtRoTxC9zr1OZ8O+HLj+y7S2BEVvbxLGZW74GDj1rutNtLC2tFexKSJIAfNVg28euR2+lY/jqe5s/h9rL2FvLNcNbmGOOFCzZf5OAPTdn8KveGdMXQ/CWmaWQFNrbIj/wC9j5j+ea8XEVZ1qftJO13a35/mj2aFGNGpyJX0vcz/ABJ4du9d8QeG7gTRLYabctdTxtnc7Bf3eO3Bz19au+J/EVr4W0JtVu4ZJ1EiRJFFjc7M2ABn8/wrRsNQsdUsY77TrqO6tZM7JYm3K2Dg4P1BrE8UeHJvEV3of+kpHa2F8t5NEykmXaDtA/GsISUpwp19Ix/4f7+hvOLUZTpauX/DGjqejQajGZAPKuAOHA6+xrz+48PLp3iCfUZoXW8liERYtlSoOeK7bxf4iXwr4VutaNv9peIqkcO7b5jMwUDOD65/CtaW2i1CyVLuAAsoJXOSh9jXRh8TUoQTfwvQ5q+Gp1ZNL4lqeL6hqF4PGej6RaS7ImSS4uRgHcgGFHPvXQ4NX9S8LR6fqjaqsAkkaPyvtAzkJnOD+NcjrV7dDxXoOk2czRiZ3nuNveNR0PsTmvcp1I10vZ9F/mzxJ05Um+fub+DXNaLZ3T+Lde1S6gkiDMlvBvXGUUckexOK6raKNopKrZNLqJwTafYpm6tRfCxM6C5KeYIs/MVzjOPTNT4rA06wu5PHOsatdW7RwrFHbWxb+NcbmI/GujwKqaUWkn0Qo67keKMVJgUYFZ8xViPFGKkwKMCjmCxLto2e9SbaNtY3Rvysj2e9Gz3qTbRtoug5WR7PejZ71Jto20XQcrI9nvRs96k20baLoOVkez3o2e9SbaNtF0HKyPZ70bPepNtG2i6DlZHs96NnvUm2jbRdBysj2e9Gz3qTbRtoug5WR7PejZ71Jto20XQcrI9nvRs96k20baLoOVkez3o2e9SbaNtF0HKyPZ70bPepNtG2i6DlZHs96NnvUm2jbRdBysj2e9Gz3p+005I3kcIilmJwAOpo5kHKzCXVxJ4uk0GO33CK2E8k277pJwFxj05610tlo02ogrt2wEYZ2HBHoPWsRbTw34P1vVNa8QaqJry/KEWUY3OiquAvH9cDpXMa98YtVu73+ztAtE062CZMrYaXHbHZf1+tYVq/O+XDrZXb+Wo4qnSV8Q/ktz1eJPC/gXRYoWmhsLeNcLvbLNzk4HJPPpXnfhT4rxzeJtTXVpZW028vG+yzORtt4xwo24zg455/rXmN1dXN7cPcXlxJcTP955GLMfxNVVRI1CIoVR2Feepe5Pn1lK2v4v8AQiePlzR9krJdD6/VldA6MGVhkEHIIrE8XzXlv4K1iWwiMl19lkWNQQDuIxnn0zn8K+d/C/jrxDoltqEdldF1nZUQzkyCFUBHyAnAzn07VW1PXNX1mTzNT1Ge6PUB3+UfQdB+FTOk6FXletrf52/Q7JZpCdPSLuz17SfGvhfwb4N0vRhcm9urW3VZIrUbh5hGW+b7v3iehNYEnxrv7icS2Gk2y2uSNsrMzN+Ixj8q8rm3mCQRjLlTjnHNNtIzDaxxHqo5+tXKMZwlVm/eb/zv+hwPH1tIw0SR6lq/xC0nxVFplvrNldWMNneR3brbssom2ZwpztwMn3rstT+K/hq28NXuo6fdia8hj3RW0yMhdicAdPfsa+fIpkmUtGSQCVzjvSTwLcRiNiQNwbjviiCtUjTr/DF7fmNY+qk3Gzb6n1tpd/HqukW9yTAzyxK0iROJFViOVz3rD1TwpaG/GrWdshuUQx9PmCk5IB9Pavml7yewie6tpnhlQZDIxU5+orptL+IPjKxhjxrMsvyjKzASD/x7JqaaqU4+1g7Jux1PMKVVclWJ1fiia4k8ReHtGt5pInmuTPLsYqdkYzg+x/pXUiuHT4ky3t1FJrGlWzSr8v2mAFXAPXg5B/SrHiW8j1VvD+n2Fxvjv7wOXjJ+5H8zfTt+Ve1QqxxCjBaWvf8AM4m4LmlF3OwpaR3SKMvK6og6sxwBT8VJtyjaKfto20XQcoyin7aNtF0HKSbaNtSYFLxWNzexFto21LxRxRcLEW2jbUvFHFFwsRbaNtS8UcUXCxFto21LxRxRcLEW2jbUvFHFFwsRbaNtS8UcUXCxFto21LxRxRcLEW2jbUvFHFFwsRbaNtS8UcUXCxFto21LxRxRcLEW2jbUvFHFFwsRbaNlFxPb2tu9xcSpFEgyzscAV51r/juSfda6LmKPobg/eb/dHb69fpUSqRjuZzmoLU6fXfE2n6IhjZhPd44hQ9P949q4rUvHutXatDYMNNhbg+Sf3jD3fr+WK5N2ZnLMxZmOSSckmkzXDUquZxSrT6OwpZncszFmPJJPJqFYFW5knySzgD6YommSCLzHzjIHFS5pLnhG60UtPut/wDmdm7FeSZhqEcCYxtLP/Sp6jEKCdp8Hew2k+1RSyyC+ggQ4DAs/GeK35Y1Wo01stfldv/JE7bllQBwBgVTtcyXVzPk4LBAD7VcowB0FZQq8sJRtrL/O/wCg7ahkZxkZ9KRt2xgn3scZqrArNfXMzKQBhFz6VbDLv27huxnFXUp+zlyp30T/AAuNO6IbOFoLRImxuHXHrSwzrPvKAgKxXJ71KckEA4NQ2sH2e2WMnJ5JPqacpRqKdSb95v8AzuG1kh00KTx+XICVznrRPJ5NtJJ/cUkU2G4EzSBVOEbbn1p8sSTRGOQZU9RUq8JxhV2T29bX/AW+qEt2ka2jaU/ORk8YrX0jW73RboTWzAoT88Tfdb/A+9ZEriG3dx0Rcim2hkaziaVizkZJNDi2nXWiv/wfwHGVnY9F1vVYPFmmaXpdgj5u72MXUZGTHGvzHJ9OBzXoQQYrwS2uZ7S5S4tpWilQ5VlOCK9P8N+M7fUtlnqO23uzwrdFkP8AQ+1dMcVzwjB9P1O6jNOTct2dbsHrRsHrT6K0udvKM2D1o2D1p9FFxcpJto21NspNprHmN+Ui20bal2mjaaOYOUi20bal2mjaaOYOUi20bal2mjaaOYOUi20bal2mjaaOYOUi20bal2mjaaOYOUi20bal2mjaaOYOUi20bal2mjaaOYOUi20bal2mjaaOYOUi20bal2mjaaOYOUi20bal2moriaG1t3nuZUiiQZZ3OAKOcOWwbawde8UaboSFHbz7s/dgQ8/8CPYVyviL4gSS77TQ8xx9DcsPmP8Aujt9Tz9K4Bnd3Z5GLsxyWJySaxlW6I4auIUdImnrOvajrdwZLyb92D8kK8In4f1rKoormbb3OFtvVhRRRSIbILmBpzEMgKr7mB71PRRWkqkpRUHsiba3CmeTH5/nY+fG3Oe1PoqVJq9nuMKKKKkAqrCjtqU8zKQFARc96tUoranVcFJLqrfiJq4lFFFZXGQ20H2eHZncxJYn1NTUUVU5yqSc5bsSVlZCMquhRwGU9QaUAAAAYAooqbu1hhRRRSA7jw143ltCllrDNNb9Fm6tH9fUfrXpkEsVxCk8EiyxONyupyCK+e63dA8TX+gzYiJmtWOXgY8H3Hoa3hUa3OyliGtJbHtmKMVQ0jWbDW7T7RZS7sffjP3kPoRWmF4roU7npxXMrol4pMU/bRtrLmN+UZijFP20baLhYZijFP20baLhYZijFP20baLhYZijFP20baLhYZijFP20baLhYZijFP20baLhYZijFP20baLhYZijFP20baLhYZijFJPJDbQPPcSpFEgyzucAD615r4j+IbvutNAzGvQ3TDk/7oPT6mk52MatSNJXkdbr/inTdBjKSv512RlbdDz+J7CvI9b8Q6lrtxvvJcRA5SFOEX/E+5rKeR5JGkkdndjksxySaTNZSk2eRVxEqjtshKKKKhGDCiiikMKKKKCWFFFFAgooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKALen6heaZeJd2M7Qyr3HcehHcV634Z8ZWetottcbbW/A/1ZPyye6n+leM0oZlYMrFWByCDgiqUmjelWlTemx6xN8VNBQkQ2d5N77VUfzrPl+LcIz5Ghu3+/cAfyU15TRX3Ucqwq3jf5s+elneMe0kvkj0iT4s6gf9TpFun+/Izf4VUk+KXiFj+7t7KMf9c2P82rgqdWyy/Cr7COeWaYyW9RnZP8SfFDn5bi3j/wB2Ef1zVZ/iB4tb/mK7fpDH/wDE1y4BPQZpdj/3D+VarB4dbQX3GTx+Ke9R/ezoW8ceK3znWZRn0VR/IVC3i/xO3XXLofR8fyrCIIODRVrDUVtBfcjN4uu96j+9mx/wlPiT/oO33/f9v8aT/hKPEZ/5jl9/3/b/ABrIoq/Y0/5V9yI+sVv5397Nf/hJ/EX/AEHL7/v+1H/CUeI/+g5e/wDf9v8AGptM8Pw6jYrdPr+m2ZJI8qeQq4x6jFXf+ERtv+hr0b/v8f8ACs3GgnblX3f8A1UsQ1dSf3/8Ez08WeJY/u63ef8AApSf51MvjXxUvTWp/wAdp/mKwZECSMgdXCkjcvQ+4ptU8PRe8F9yIWKrrab+9nTL498WqeNXY/WJD/7LU6fEbxYv3r6N/wDehT+grkqKh4TDveC+5Gix2JW1R/ezt0+J/iZcbls3+sR/oatx/FfWF/1um2j/AO7uX+prz2is3l+Gf2EarM8YtqjN/XPFup6/cbrttkIPyQIcIv8Aifc1j+evda0dK0SHU7d5pNasLEq23ZcSFWPuOOlaP/CIWpH/ACNej/8Af4/4VyTy3A7ONvmy/rmKl7zlf7jnRKnrSiRD3pl1ALa7lt1njnEbFRJEcq/uD6VBWcskw8tYtr+vQI5lVW6Rc3L6ilqlSgkdCa5JZB/JU+9GyzT+aP4lyiq4eXtkj6U4SSDkrx9K4Z5JiY/DZ/M6o5jSfxXRNRUfnDuDThIp74rgqYHEUvigzpjiaU/hkh1FFFcZvcKKKKQBRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAUqKKK/UD4oKdTadTQGlpOuapocssmmXPkNKAHOxWyB9Qa1v+FgeLP+gmP+/Ef/AMTXL0hqXThJ3aRrGrOKtF2Ojisdd8Y3U+oPcW8kyYR2lkSPtxxxU/8Awgeu/wDPSy/8CVrlKKXJJaRaS9P+CHNF6yV36lq9s5tPvprK4KGWI4bYwYfmKr0lGa0sZvyFopMmjNOwhaKWPYZVErFUJG5gMkD6V0/9n+Bv+hivv/AQ1nKXL0ZcYOWzOXorc1O08Lw2LPpesXVzcgjEclvtBHfntWRbLbvdxJdzNDblgJHRdxUeuO9NSuricWnYiorqP7P8D/8AQw3n/gKf8KztWtvDsFsjaPqlxdzFsMkkGwAeuahVE3az+4t02le6+8yKKKK1MhKSiimB0dr4J8TXtpFd22nb4ZVDo3nIMg+xanT+BvFFvbyXEumbY41LsfOjOABk/wAVc5vcdGI/Gje5GCx/Os7VL7r7v+CbXp22f3/8A6KDxz4ntreOCHUQscShVHkxnAHT+Gi68beJby0ltLjUA8UqlXXyUGQfoK5yij2VP+VB7WdrXYdKM0lFamI4MR04rX0jxFqGjeb9kEDebjd5sQfp6fnWNS1hOhSqO84ps1jVnD4WdcPH2snqlmD/ANe61jX2ozapeveT+X5j4z5aBRwMdBWTSgkHIOK8nE5PTqr3JNfijvpZjOPxq5coqBZWHUZqVZFbvg181ictr4fWSuu6PWo4ulV0i9R1FFFeadYUUUUAFFFFABRRRQAUUUUAFFFFABRRRQBSooor9QPijpLXWPDENnFFc+EvtEyqA8v2113n1wBxTp9Z8KyW8iQ+EPKkZSFk+3Odp7HGOa5rrRU+yi3fX72a+1la2n3IKDSUVrYyCiiigDorHxjq+n2MVnAloY4hhd1upP4mp5PHetyxPG0dlhgVP+jL3rlqKy9jTbvymvtZrS4vU5pKKK1MgooooAKKKKACiiigAooooA2tI8S6jotu8FmtuUdtx8yEMc/WtL/hPtd/552X/gOtcnRWbpQk7tGiqzSsmT3dzLe3kt3MEEkrFm2KFGfYCoKKK0StoiG76sKKKKBGjpN3ptncvJqelf2jEVwsfnGLafXI61tf254R/wChM/8AJ6T/AArlKKzlTjJ3f5s0U2lZfkaGq3OnXd2JdN03+z4doBi84yZPrk1n0UVaVlZEN3dwooopiClBwaSigCZZSMAnNTAgjIqnUkblTjsa+dzHKozTq0FaXbv/AME9bC45xfJU2LNFFFfHHvhRRRQAUUUUAFFFFABRRRQAUUUUAUqKKK/UD4oUUHrRRVIBKKKKYBRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFLRRQBaTJUZp1FFfmeIVq00u7/M+xpO9OL8kFFFFYGgUUUUAFFFFABRRRQAUUUUAf//Z", "data:image/jpeg;base64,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", "data:image/jpeg;base64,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", "data:image/jpeg;base64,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GKfto20AMxRin7aNtADMUYp+2jbQAzFGKfto20AMxV3S9U1HRdUg1PSrp7S8gbdHKnUf0I9jwaq7aNtA07bF3Wda1TxBqsuqaxePd3kuN0j4HA6AAcAewrPxT9tG2gG76sZijFP20baBDqKMUYouFgooxRii4WCijFGKLhYKKMUYouFgooxRii4WCijFGKLhYKKMUYouFgooxRii4WCijFGKLhYKKMUYouFgooxRii4WCijFGKLhYKKMUYouFgooxRii4WCijFGKLhYKKMUYouFgooxRii4WCijFGKLhYKKMUYouFgooxRii4WCijFGKLhYKKMUYouFgooxRii4WCijFGKLhYdijFOxRikK43FGKdijFAXG4oxTsUYoC43FGKdijFAXG4oxTsUYoC43FGKdijFAXG4oxTsUYoC43FGKdijFAXG4oxTsUYoC43FGKdijFAXG4oxTsUYoC43FGKdijFAXG4oxTsUYoC43FGKdijFAXG4oxTsUYoC43FGKdijFAXG4oxTsUYoC43FGKdijFAXG4oxTsUYoC43FGKdijFAXG4oxTsUYoC43FGKdijFAXG4oxTsUYoC43FGKdijFAXHUUUUCCiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooA//2Q==", "data:image/jpeg;base64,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"];
 const themes=["Bitkiler","Hayvanlar","Su döngüsü","Tozlaşma","Dünya ve uzay","Ses dalgaları","Okyanus"];
 films.forEach((film,i)=>{
   const card=button("",()=>openFilm(film));
   const img=new Image();img.alt="";img.src=posters[i];
   const title=document.createElement("strong");title.textContent=film.name;
   const meta=document.createElement("small");meta.textContent="▶  "+themes[i]+"  ·  40 sn";
   card.append(img,meta,title);
   $("filmGallery").append(card);
 });
 for(const shelf of [$("bioShelf"),$("bioCourse")]){
   shelf.append(button("🎬 Doğa Sineması · "+films.length+" film",()=>pickStudy(3)));
 }
}
