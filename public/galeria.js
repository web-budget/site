(function () {
  var telas = [
    { id: 'visao-geral', nome: 'Visão geral', linha: 'O ano, a reserva e o custo de vida.' },
    { id: 'periodo', nome: 'Período', linha: 'Meta, orçamento e os próximos 30 dias.' },
    { id: 'movimentos', nome: 'Movimentos', linha: 'Receitas e despesas do período.' },
    { id: 'fatura', nome: 'Faturas', linha: 'As compras do cartão, por centro de custo.' },
    { id: 'importacao', nome: 'Importações', linha: 'O OFX conferido antes de salvar.' },
    { id: 'saldos', nome: 'Saldos', linha: 'Cada carteira, livre e nos cofrinhos.' },
    { id: 'fechamento', nome: 'Fechamento', linha: 'Pendências resolvidas, resultado gravado.' },
    { id: 'celular', nome: 'No celular', linha: 'Movimentos numa tela de 390 px.', celular: true }
  ];

  var section = document.getElementById('telas');
  if (!section) return;

  function cap(t) {
    var size = t.celular ? 'width="780" height="1690"' : 'width="2000" height="1250"';
    return (
      '<span class="cap' + (t.celular ? ' celular' : '') + '">' +
      '<img class="tema-claro" src="/img/telas/' + t.id + '-claro.webp" alt="Tela ' + t.nome + ' do webBudget, tema claro" ' + size + ' loading="lazy" decoding="async" />' +
      '<img class="tema-escuro" src="/img/telas/' + t.id + '-escuro.webp" alt="Tela ' + t.nome + ' do webBudget, tema escuro" ' + size + ' loading="lazy" decoding="async" />' +
      '<span class="cap-erro">' + t.nome + '</span>' +
      '</span>'
    );
  }

  function figura(t, i) {
    return (
      '<figure class="' + (t.celular ? 'g-celular' : '') + '">' +
      '<button type="button" class="cap-btn" data-ampliar="' + i + '" aria-label="Ampliar ' + t.nome + '">' + cap(t) + '</button>' +
      '<figcaption class="cap-legenda"><b>' + t.nome + '</b><span>' + t.linha + '</span></figcaption>' +
      '</figure>'
    );
  }

  var lista = section.querySelector('.abas-lista');
  var painel = section.querySelector('.abas-painel');
  lista.innerHTML = telas
    .map(function (t, i) {
      return '<button type="button" class="aba" role="tab" id="aba-' + t.id + '" aria-controls="abas-painel" aria-selected="' + (i === 0) + '" tabindex="' + (i === 0 ? 0 : -1) + '" data-aba="' + i + '"><b>' + t.nome + '</b><small>' + t.linha + '</small></button>';
    })
    .join('');

  function mostrarAba(i, foco) {
    var abas = lista.querySelectorAll('.aba');
    abas.forEach(function (a, j) {
      a.setAttribute('aria-selected', String(j === i));
      a.tabIndex = j === i ? 0 : -1;
    });
    painel.setAttribute('aria-labelledby', abas[i].id);
    painel.innerHTML = figura(telas[i], i);
    if (foco) abas[i].focus({ preventScroll: true });
    var a = abas[i];
    if (a.offsetLeft < lista.scrollLeft) lista.scrollLeft = a.offsetLeft - lista.offsetLeft;
    else if (a.offsetLeft + a.offsetWidth > lista.scrollLeft + lista.clientWidth) lista.scrollLeft = a.offsetLeft + a.offsetWidth - lista.clientWidth - lista.offsetLeft;
  }

  lista.addEventListener('click', function (e) {
    var a = e.target.closest('[data-aba]');
    if (a) mostrarAba(Number(a.dataset.aba));
  });

  lista.addEventListener('keydown', function (e) {
    var atual = Number(document.activeElement.dataset.aba);
    if (isNaN(atual)) return;
    var passo = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
    if (!passo) return;
    e.preventDefault();
    mostrarAba((atual + passo + telas.length) % telas.length, true);
  });

  mostrarAba(0);

  var dialog = document.querySelector('.ampliada');
  var aberta = 0;

  function ampliar(i) {
    aberta = (i + telas.length) % telas.length;
    var t = telas[aberta];
    dialog.querySelector('.ampliada-img').innerHTML = cap(t);
    dialog.querySelector('.ampliada-titulo').innerHTML = '<b>' + t.nome + '</b> <span class="muted">' + t.linha + '</span>';
    dialog.querySelector('.ampliada-contador').textContent = aberta + 1 + ' de ' + telas.length;
    if (!dialog.open) dialog.showModal();
  }

  section.addEventListener('click', function (e) {
    var b = e.target.closest('[data-ampliar]');
    if (b) ampliar(Number(b.dataset.ampliar));
  });

  dialog.addEventListener('click', function (e) {
    var b = e.target.closest('[data-ampliada]');
    if (b) {
      if (b.dataset.ampliada === 'fechar') dialog.close();
      else ampliar(aberta + Number(b.dataset.ampliada));
      return;
    }
    if (e.target === dialog) dialog.close();
  });

  dialog.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowRight') ampliar(aberta + 1);
    if (e.key === 'ArrowLeft') ampliar(aberta - 1);
  });

  document.addEventListener(
    'error',
    function (e) {
      if (e.target.tagName === 'IMG' && e.target.closest('.cap')) e.target.closest('.cap').classList.add('falhou');
    },
    true
  );
})();
