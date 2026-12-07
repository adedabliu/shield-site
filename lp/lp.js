/* Shield LP: formulário curto -> grava o lead (Supabase, só inserção) -> abre o WhatsApp. */
(function () {
  var WA = '5512991346990';
  var SB_URL = 'https://gfzqczskhmdxdbfqowhk.supabase.co/rest/v1/leads_lp';
  var SB_KEY = 'sb_publishable_0rAdgpsrJtIcjeNq7Bb7cw_Untt0CS-'; // chave pública: só permite inserir em leads_lp
  var PIXEL = document.documentElement.getAttribute('data-pixel') || '';
  var VAR = document.documentElement.getAttribute('data-var') || 'A';

  if (PIXEL) {
    !function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');
    fbq('init', PIXEL);
    fbq('track', 'PageView');
  }

  var utm = new URLSearchParams(location.search);
  var origem = (utm.get('utm_content') || utm.get('utm_campaign') || '').slice(0, 200);

  var form = document.getElementById('qualifica');
  var err = document.getElementById('err');
  var done = document.getElementById('done');
  var waLink = document.getElementById('walink');
  var btn = form.querySelector('button[type=submit]');
  var started = false;

  form.addEventListener('input', function () {
    if (!started) { started = true; if (window.fbq) fbq('trackCustom', 'IniciouFormulario', { variante: VAR }); }
  });

  // Máscara simples do WhatsApp: (12) 99999-9999
  var tel = form.elements.whatsapp;
  tel.addEventListener('input', function () {
    var n = tel.value.replace(/\D/g, '').slice(0, 11);
    tel.value = n.length > 6 ? '(' + n.slice(0, 2) + ') ' + n.slice(2, n.length - 4) + '-' + n.slice(-4)
              : n.length > 2 ? '(' + n.slice(0, 2) + ') ' + n.slice(2) : n;
  });

  function val(name) {
    var el = form.elements[name];
    if (!el) return '';
    if (el.length && el[0] && el[0].type === 'radio') {
      for (var i = 0; i < el.length; i++) if (el[i].checked) return el[i].value;
      return '';
    }
    return (el.value || '').trim();
  }

  function salvar(lead) {
    if (!window.fetch) return Promise.resolve(false);
    var req = fetch(SB_URL, {
      method: 'POST', keepalive: true,
      headers: { 'apikey': SB_KEY, 'Authorization': 'Bearer ' + SB_KEY, 'Content-Type': 'application/json', 'Prefer': 'return=minimal' },
      body: JSON.stringify(lead)
    }).then(function (r) { return r.ok; }).catch(function () { return false; });
    var limite = new Promise(function (ok) { setTimeout(function () { ok(false); }, 2500); });
    return Promise.race([req, limite]);
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    err.textContent = '';
    var d = {
      nome: val('nome'), whatsapp: val('whatsapp').replace(/\D/g, ''), imovel: val('imovel'), credito: val('credito'),
      situacao: val('situacao'), cidade: val('cidade'), tipo: val('tipo'), finalidade: val('finalidade')
    };
    if (d.nome.length < 2) { err.textContent = 'Informe o seu nome.'; return; }
    if (!/^\d{10,11}$/.test(d.whatsapp)) { err.textContent = 'Confira o WhatsApp com DDD, por exemplo (12) 99999-9999.'; return; }
    if (!d.imovel || !d.credito) { err.textContent = 'Escolha o valor do imóvel e o crédito que você busca.'; return; }
    if (!form.elements.lgpd.checked) { err.textContent = 'Marque a autorização para a gente te chamar com a simulação.'; return; }

    var imovelIdx = form.elements.imovel.selectedIndex;   // 1 = até 500 mil ... 4 = acima de 2 mi
    var creditoIdx = form.elements.credito.selectedIndex; // 1 = até 200 mil ... 4 = acima de 1 mi
    var prioridade = (creditoIdx >= 3 || (imovelIdx >= 3 && d.situacao !== 'financiado')) ? 'P1'
                   : (imovelIdx >= 2 ? 'P2' : 'P3');

    var linhas = ['Olá, Shield! Quero uma simulação de crédito com garantia de imóvel.', '',
      'Nome: ' + d.nome,
      'Valor estimado do imóvel: ' + d.imovel,
      'Crédito que busco: ' + d.credito];
    if (d.cidade) linhas.push('Cidade do imóvel: ' + d.cidade);
    if (d.tipo || d.situacao) linhas.push('Imóvel: ' + [d.tipo, d.situacao].filter(Boolean).join(', '));
    if (d.finalidade) linhas.push('Para: ' + d.finalidade);
    linhas.push('', '#' + prioridade + ' · LP ' + VAR + (origem ? ' · ' + origem : ''));
    var url = 'https://wa.me/' + WA + '?text=' + encodeURIComponent(linhas.join('\n'));

    btn.disabled = true; btn.textContent = 'Enviando…';
    var robo = val('empresa') !== '';
    var gravar = robo ? Promise.resolve(true) : salvar({
      marca: 'shield', variante: VAR, prioridade: prioridade, origem: origem || null,
      nome: d.nome.slice(0, 120), whatsapp: '55' + d.whatsapp,
      cidade: d.cidade || null, tipo: d.tipo || null, situacao: d.situacao || null,
      imovel: d.imovel, credito: d.credito, finalidade: d.finalidade || null, consentimento: true
    });

    gravar.then(function () {
      if (window.fbq && !robo) {
        fbq('track', 'Lead', { content_name: 'home-equity-lp-' + VAR, content_category: prioridade });
        fbq('trackCustom', 'Lead' + prioridade, { variante: VAR });
      }
      waLink.href = url;
      form.style.display = 'none';
      done.style.display = 'block';
      done.focus();
      setTimeout(function () { window.location.href = url; }, 1200);
    });
  });
})();
