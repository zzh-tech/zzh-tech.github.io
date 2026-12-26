(function () {
  'use strict';

  var figure = document.querySelector('[data-research-cloud]');
  if (!figure) return;

  // Use the latest publication year and its two preceding years. Collapsed
  // years and preprints count; commented-out entries are not DOM elements.
  var sections = Array.from(document.querySelectorAll('.publication-year')).map(function (section) {
    return { element: section, year: Number(section.querySelector('.publication-year-label').textContent.trim()) };
  }).filter(function (section) { return Number.isFinite(section.year); });
  if (!sections.length) return;
  var latestYear = Math.max.apply(null, sections.map(function (section) { return section.year; }));
  var yearRange = (latestYear - 2) + '–' + latestYear;
  var titles = sections.filter(function (section) { return section.year >= latestYear - 2; }).flatMap(function (section) {
    return Array.from(section.element.querySelectorAll('.publication-entry > b'), function (title) {
      return title.textContent.normalize('NFKC');
    });
  });
  // Display names group title aliases; visual tiers express the research
  // priorities, while the tooltip retains the actual number of matching papers.
  var topics = [
    ['Code', /\bcode\b|\bcoding\b|\bprogramming\b/i, 1, true],
    ['Spatial', /\bspatial\b/i, 1],
    ['Agent', /\bagents?\b|\bagentic\b/i, 1],
    ['VLM', /\bvision-language\b|\bvlms?\b/i, 1],
    ['Efficiency', /\befficien(?:t|cy)\b/i, 1],
    ['3DGS', /\bgaussian\b|\b3dgs\b/i, 1],
    ['Active', /\bactive\b/i, 2],
    ['Sports', /\bsports\b/i, 2],
    ['Reconstruction', /\breconstruction\b/i, 2],
    ['Rendering', /\brender(?:ing)?\b|\bgaussian\b|\b3dgs\b|\bnerf\b/i, 2],
    ['Avatar', /\bavatars?\b/i, 2],
    ['Photography', /\bphotograph(?:y|ic)\b/i, 2],
    ['Motion', /\bmotion\b/i, 3],
    ['Diffusion', /\bdiffusion\b/i, 3],
    ['Restoration', /\brestoration\b|\bframe interpolation\b|\bdeblurring\b/i, 3],
    ['Reasoning', /\breasoning\b/i, 3],
    ['NeRF', /\bnerf\b/i, 3]
  ];
  var words = topics.map(function (topic) {
    return { label: topic[0], tier: topic[2], pinned: Boolean(topic[3]), count: titles.filter(function (title) { return topic[1].test(title); }).length };
  }).filter(function (word) { return word.count > 0 || word.pinned; });
  if (!words.length) return;

  var svg = figure.querySelector('svg');
  var namespace = 'http://www.w3.org/2000/svg';
  var group = document.createElementNS(namespace, 'g');
  svg.appendChild(group);
  figure.hidden = false;
  figure.querySelector('figcaption').textContent = 'Keywords · ' + yearRange;
  figure.querySelector('svg > title').textContent = 'Research keywords · ' + yearRange;
  var visibleCount;

  // Staggered rows form a compact silhouette. Pack the measured text widths
  // after sizing so shorter labels and absent topics do not leave wide gaps.
  // All labels stay horizontal; coordinates are [center x, center y, maximum width, height].
  var positions = {
    'Code': [110, 110, 205, 48],
    'Spatial': [115, 60, 190, 46],
    'Agent': [265, 110, 132, 48],
    'VLM': [260, 60, 124, 46],
    'Efficiency': [245, 160, 220, 34],
    'Active': [80, 202, 104, 28],
    'Rendering': [110, 20, 150, 27],
    'Avatar': [205, 20, 90, 27],
    'Reconstruction': [225, 202, 220, 26],
    'Sports': [85, 234, 84, 26],
    '3DGS': [85, 160, 140, 46],
    'Photography': [230, 234, 180, 26],
    'Motion': [65, 263, 70, 20],
    'Restoration': [160, 263, 128, 20],
    'Diffusion': [255, 263, 100, 20],
    'Reasoning': [290, 20, 90, 18],
    'NeRF': [315, 263, 46, 18]
  };
  var rows = [
    { labels: ['Rendering', 'Avatar', 'Reasoning'], center: 162 },
    { labels: ['Spatial', 'VLM'], center: 158 },
    { labels: ['Code', 'Agent'], center: 172 },
    { labels: ['3DGS', 'Efficiency'], center: 166 },
    { labels: ['Active', 'Reconstruction'], center: 174 },
    { labels: ['Sports', 'Photography'], center: 168 },
    { labels: ['Motion', 'Restoration', 'Diffusion', 'NeRF'], center: 162 }
  ];
  var maxCount = Math.max(1, Math.max.apply(null, words.map(function (word) { return word.count; })));

  function draw(word) {
    var position = positions[word.label];
    var node = document.createElementNS(namespace, 'text');
    var prominence = word.count / maxCount;
    var size = word.tier === 1 ? 58 + 16 * prominence : word.tier === 2 ? 31 + 5 * prominence : 18 + 5 * prominence;
    var width = position[2];
    var height = position[3];
    node.textContent = word.label;
    node.setAttribute('font-size', size);
    node.setAttribute('font-weight', word.tier === 1 ? '750' : word.tier === 2 ? '550' : '450');
    node.setAttribute('fill', word.tier === 1 ? '#285276' : word.tier === 2 ? '#5a7485' : '#8b999f');
    node.setAttribute('data-tier', word.tier);
    node.setAttribute('data-keyword', word.label);
    node.setAttribute('data-count', word.count);
    group.appendChild(node);

    var box = node.getBBox();
    size *= Math.min(1, width / box.width, height / box.height);
    node.setAttribute('font-size', size.toFixed(2));
    box = node.getBBox();
    node.setAttribute('x', (-box.x - box.width / 2).toFixed(2));
    node.setAttribute('y', (-box.y - box.height / 2).toFixed(2));
    node.setAttribute('transform', 'translate(' + position[0] + ' ' + position[1] + ')');
    var tooltip = document.createElementNS(namespace, 'title');
    tooltip.textContent = word.label + ' · ' + word.count + (word.count === 1 ? ' matching title' : ' matching titles') + ' · ' + yearRange;
    if (word.pinned) tooltip.textContent += ' (featured research direction)';
    if (word.label === 'Rendering') tooltip.textContent += ' (rendering, Gaussian / 3DGS, NeRF)';
    if (word.label === 'Restoration') tooltip.textContent += ' (restoration, frame interpolation, deblurring)';
    node.appendChild(tooltip);
  }

  function packRows() {
    rows.forEach(function (row) {
      var nodes = row.labels.map(function (label) { return group.querySelector('[data-keyword="' + label + '"]'); }).filter(Boolean);
      if (!nodes.length) return;
      var gap = 8;
      var width = nodes.reduce(function (sum, node) { return sum + node.getBBox().width; }, 0) + gap * (nodes.length - 1);
      var cursor = row.center - width / 2;
      nodes.forEach(function (node) {
        var box = node.getBBox();
        var center = cursor + box.width / 2;
        node.setAttribute('transform', 'translate(' + center.toFixed(2) + ' ' + positions[node.getAttribute('data-keyword')][1] + ')');
        cursor += box.width + gap;
      });
    });
  }

  function render() {
    var displayWords = words.filter(function (word) { return figure.clientWidth >= 130 || word.tier < 3; });
    var nextCount = displayWords.length;
    if (visibleCount === nextCount) return;
    visibleCount = nextCount;
    group.replaceChildren();
    displayWords.forEach(draw);
    packRows();
    // Crop to the actual silhouette so hidden/absent terms leave no empty rim.
    var bounds = group.getBBox();
    svg.setAttribute('viewBox', [bounds.x - 8, bounds.y - 8, bounds.width + 16, bounds.height + 16].join(' '));
    figure.querySelector('desc').textContent = 'Number of public publication titles from ' + yearRange + ' mentioning each keyword (including preprints): ' + words.map(function (word) {
      return word.label + ': ' + word.count;
    }).join('; ') + '. Commented-out publications are excluded. Visual emphasis follows research priorities; the counts are title frequencies. Code is a featured research direction and remains visible even with no matching titles; its aliases are code, coding, and programming. 3DGS groups Gaussian and 3DGS mentions; Agent includes agentic; VLM includes vision-language and VLM mentions; Rendering groups rendering, Gaussian/3DGS, and NeRF mentions; Efficiency includes efficient and efficiency; Photography includes photography and photographic; Restoration groups restoration, frame interpolation, and deblurring.' + (displayWords.length < words.length ? ' Only the primary and secondary research topics are shown in this compact view.' : '');
  }

  function start() {
    render();
    if (window.ResizeObserver) new ResizeObserver(render).observe(figure);
  }
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(start);
  } else {
    start();
  }
}());
