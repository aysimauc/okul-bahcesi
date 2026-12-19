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
  if (trialConclusionText) $("trialNote").textContent = trialConclusionText;
  $("launchTrial").disabled = Boolean(activeTrial);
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
  $("oscillator").classList.remove("moving");
  $("swingTime").textContent = duration.format(period*3) + " sn";
  $("swingCount").textContent = "3 / 3 salınım";
  trialConclusionText = "";
  $("trialNote").textContent = comparableTrials()
    ? "Aynı kütlede iki farklı ip uzunluğu ölçtün. Şimdi tablodaki sürelerden bir sonuç çıkar."
    : "Ölçüm kaydedildi. Aynı kütleyi koru ve farklı bir ip uzunluğu seç.";
  saveTrials();
  renderTrialLog();
}
$("launchTrial").addEventListener("click",() => {
  if (activeTrial) return;
  if (!hipotez) {
    $("trialNote").textContent = "Önce üç tahminden birini seç.";
    return;
  }
  const length = Number($("cordLength").value);
  const mass = Number($("bobMass").value);
  const period = currentPeriod(length);
  activeTrial = {length,mass,period,started:performance.now()};
  $("oscillator").style.setProperty("--period",period + "s");
  $("oscillator").classList.add("moving");
  $("trialNote").textContent = "Sarkaç hareket ediyor. Üç tam salınım tamamlanınca ölçüm kaydedilecek.";
  renderTrialLog();
  const tick = (time) => {
    if (!activeTrial) return;
    const elapsed = (time - activeTrial.started)/1000;
    $("swingTime").textContent = duration.format(Math.max(0,Math.min(elapsed,period*3))) + " sn";
    $("swingCount").textContent = Math.max(0,Math.min(Math.floor(elapsed/period),3)) + " / 3 salınım";
    if (elapsed >= period*3) finishTrial();
    else trialAnimation = requestAnimationFrame(tick);
  };
  trialAnimation = requestAnimationFrame(tick);
});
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
  $("oscillator").classList.remove("moving");
  $("swingTime").textContent = "0,0 sn";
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
  context.fillText("ELDEKİYLE ÖĞREN / OKUL BAHÇESİ",74,70);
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
  ctx.fillText("ELDEKİYLE ÖĞREN / OKUL BAHÇESİ",70,69);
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
 hush();gardenPage("picker");$("stepsView").hidden=false;schoolStep=n;setTrail($("crumbs"),n);
 $("stepName").textContent=["Kaçıncı sınıftasın?","Hangi dersi çalışalım?","Bir konu seç"][n];
 const host=$("stepChoices");host.replaceChildren();
 function option(icon,label,action,done=false){
 const b=gardenButton("",action);const sym=document.createElement("span");sym.textContent=icon;b.append(sym,document.createTextNode(label+(done?"  ✓":"")));host.append(b);
 }
 if(n===0)for(const k of ["5","6","7","8"])option(k,k+". sınıf",()=>{studyGrade=k;saveLocal("bahce.course.grade",k);pickStudy(1)});
 if(n===1)for(const [k,v] of Object.entries(subjects))option(v.symbol,studyGrade==="8"&&k==="sosyal"?"İnkılap Tarihi":v.label,()=>{studySubject=k;saveLocal("bahce.course.subject",k);pickStudy(2)});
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
