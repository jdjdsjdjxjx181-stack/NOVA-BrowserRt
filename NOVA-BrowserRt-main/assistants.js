/* NOVA custom assistant profiles. Runs after app.js and uses its local persistence. */
(function(){
  const $ = s => document.querySelector(s);
  const defaultYuki = {
    id:"yuki", name:"Юки", mainIcon:"", angryIcon:"", happyIcon:"",
    character:"Язвительная, саркастичная, немного высокомерная. Сухие замечания и поддразнивание без настоящей злобы.",
    phrases:["Хмпф. Что тебе нужно?","Не мешай… хотя ладно, спрашивай.","Не то чтобы я скучала. Просто задавай вопрос."]
  };
  if(!Array.isArray(state.assistants)) state.assistants=[];
  if(!state.assistants.some(a=>a.id==="yuki")) state.assistants.unshift({...defaultYuki});
  if(!state.activeAssistantId || !state.assistants.some(a=>a.id===state.activeAssistantId)) state.activeAssistantId="yuki";
  const active=()=>state.assistants.find(a=>a.id===state.activeAssistantId)||state.assistants[0];
  const isYuki=()=>state.activeAssistantId==="yuki";
  const oldApplySettings=applySettings;
  applySettings=function(){
    oldApplySettings();
    const a=active(); if(!a)return;
    $("#assistantName").textContent=a.name;
    $("#chatAssistantName")?.textContent;
    const icon= a.mainIcon || (a.id==="yuki" ? ({flower:"✿",star:"✦",moon:"☾",heart:"♡"}[state.settings.avatar]||"✿") : "✦");
    setAvatar(icon);
    $("#assistantMood").textContent=a.id==="yuki"?"Не мешай… но спрашивай.":"Готова к разговору.";
    const title=document.querySelector(".chat-head b"); if(title)title.textContent=a.name+" · NOVA";
  };
  function setAvatar(icon){
    const el=$("#avatar"); if(!el)return;
    if(typeof icon==="string" && icon.startsWith("data:image/")) el.innerHTML='<img alt="" src="'+icon+'" style="width:100%;height:100%;object-fit:cover;border-radius:inherit">';
    else el.textContent=icon||"✦";
  }
  function moodIcon(q){
    const a=active(); if(!a)return "";
    if(/злюсь|бесит|ненавиж|раздраж|дурак|идиот|гнев|злой/.test(q))return a.angryIcon||a.mainIcon;
    if(/спасибо|класс|отлично|рад|люблю|молодец|ура|хорошо/.test(q))return a.happyIcon||a.mainIcon;
    return a.mainIcon;
  }
  const oldLocalReply=localReply;
  localReply=function(raw){
    const a=active(); if(!a||a.id==="yuki")return oldLocalReply(raw);
    const q=raw.toLowerCase();
    const phrases=(a.phrases||[]).filter(Boolean);
    let answer;
    if(/привет|здравств|хай/.test(q)) answer=phrases[0]||"Привет. Я "+a.name+".";
    else if(/кто ты|как зовут/.test(q)) answer="Я "+a.name+". Мой характер: "+a.character;
    else if(/поиск|найти|гугл/.test(q)) answer="Введи запрос в поисковую строку NOVA — откроются результаты через выбранную поисковую систему.";
    else if(/настройк|тема|обои|цвет/.test(q)) answer="Настройки браузера находятся по кнопке ⚙ в верхней панели.";
    else if(phrases.length) answer=phrases[Math.min(phrases.length-1,1)]||phrases[0];
    else answer="Я "+a.name+". В офлайн-режиме мои ответы ограничены локальными правилами. Подключение языковой модели пока не настроено.";
    const icon=moodIcon(q); if(icon)setAvatar(icon);
    $("#assistantMood").textContent=/спасибо|класс|отлично|рад|люблю|молодец|ура|хорошо/.test(q)?"Настроение улучшилось.":/злюсь|бесит|ненавиж|раздраж|дурак|идиот|гнев|злой/.test(q)?"Кажется, она раздражена.":"Готова к разговору.";
    return answer;
  };
  function persistProfiles(){persist();renderProfiles();applySettings()}
  function renderProfiles(){
    const host=$("#assistantProfiles"); if(!host)return; host.innerHTML="";
    state.assistants.forEach(a=>{
      const b=document.createElement("button"); b.type="button"; b.className="assistant-profile-item"+(a.id===state.activeAssistantId?" active":"");
      const img=document.createElement(a.mainIcon?"img":"span");
      if(a.mainIcon){img.src=a.mainIcon;img.alt="";}else{img.className="profile-emoji";img.textContent=a.id==="yuki"?"✿":"✦";}
      const label=document.createElement("span"); label.textContent=a.name+(a.id==="yuki"?" · стандартная":"");
      b.append(img,label); b.onclick=()=>{state.activeAssistantId=a.id;persistProfiles();loadEditor(a.id)}; host.append(b);
    });
  }
  function resetEditor(){ $("#assistantEditor").dataset.id="";$("#assistantEditorTitle").textContent="Новый помощник";$("#profileName").value="";$("#profileCharacter").value="";$("#profilePhrases").value="";["profileMainIcon","profileAngryIcon","profileHappyIcon"].forEach(id=>$("#"+id).value="");$("#deleteAssistant").classList.add("hidden");$("#assistantEditorError").textContent=""; }
  function loadEditor(id){
    const a=state.assistants.find(x=>x.id===id); if(!a)return;
    $("#assistantEditor").dataset.id=a.id;$("#assistantEditorTitle").textContent=a.id==="yuki"?"Юки (стандартная)":"Редактирование помощника";
    $("#profileName").value=a.name;$("#profileCharacter").value=a.character||"";$("#profilePhrases").value=(a.phrases||[]).join("\n");
    ["profileMainIcon","profileAngryIcon","profileHappyIcon"].forEach(x=>$("#"+x).value="");
    $("#deleteAssistant").classList.toggle("hidden",a.id==="yuki");$("#assistantEditorError").textContent="";
  }
  function imageData(file){
    return new Promise((resolve,reject)=>{
      if(!file){resolve(null);return;}
      if(!file.type.startsWith("image/")){reject(new Error("Выбери файл изображения."));return;}
      if(file.size>8*1024*1024){reject(new Error("Изображение должно быть меньше 8 МБ."));return;}
      const reader=new FileReader();
      reader.onerror=()=>reject(new Error("Не удалось прочитать изображение."));
      reader.onload=()=>{const im=new Image();im.onerror=()=>reject(new Error("Не удалось открыть изображение."));
        im.onload=()=>{const scale=Math.min(1,512/Math.max(im.width,im.height));const c=document.createElement("canvas");c.width=Math.max(1,Math.round(im.width*scale));c.height=Math.max(1,Math.round(im.height*scale));c.getContext("2d").drawImage(im,0,0,c.width,c.height);resolve(c.toDataURL("image/webp",.78));};
        im.src=reader.result;
      };reader.readAsDataURL(file);
    });
  }
  $("#assistantManage").onclick=()=>{$("#assistantsModal").classList.remove("hidden");renderProfiles();loadEditor(state.activeAssistantId)};
  $("#assistantManagerClose").onclick=()=>$("#assistantsModal").classList.add("hidden");
  $("#newAssistant").onclick=()=>resetEditor();
  $("#cancelAssistantEdit").onclick=()=>loadEditor(state.activeAssistantId);
  $("#assistantEditor").onsubmit=async e=>{
    e.preventDefault(); const err=$("#assistantEditorError");err.textContent="";
    const name=$("#profileName").value.trim(), character=$("#profileCharacter").value.trim();
    if(!name||!character){err.textContent="Укажи имя и характер помощника.";return;}
    const id=$("#assistantEditor").dataset.id;
    let a=state.assistants.find(x=>x.id===id);
    const isNew=!a;
    if(isNew)a={id:"assistant-"+Date.now(),mainIcon:"",angryIcon:"",happyIcon:"",phrases:[]};
    if(a.id==="yuki" && name!=="Юки"){err.textContent="Стандартную Юки нельзя переименовать.";return;}
    try{
      const main=await imageData($("#profileMainIcon").files[0]);
      const angry=await imageData($("#profileAngryIcon").files[0]);
      const happy=await imageData($("#profileHappyIcon").files[0]);
      if(main)a.mainIcon=main;if(angry)a.angryIcon=angry;if(happy)a.happyIcon=happy;
      if(isNew&&!a.mainIcon){err.textContent="Добавь основную иконку помощника.";return;}
      a.name=name;a.character=character;a.phrases=$("#profilePhrases").value.split(/\r?\n/).map(x=>x.trim()).filter(Boolean).slice(0,30);
      if(isNew)state.assistants.push(a);
      state.activeAssistantId=a.id;persistProfiles();loadEditor(a.id);
    }catch(ex){err.textContent=ex.message||"Не удалось сохранить изображения.";}
  };
  $("#deleteAssistant").onclick=()=>{
    const a=active(); if(!a||a.id==="yuki")return;
    if(!confirm("Удалить помощника «"+a.name+"»?"))return;
    state.assistants=state.assistants.filter(x=>x.id!==a.id);state.activeAssistantId="yuki";persistProfiles();loadEditor("yuki");
  };
  // Ensure the selected profile is reflected in the card and chat after app.js initialization.
  persist();applySettings();renderProfiles();loadEditor(state.activeAssistantId);
})();