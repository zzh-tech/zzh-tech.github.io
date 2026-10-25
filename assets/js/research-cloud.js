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
    ['3DGS', /\bgaussian\b|\b3dgs\b/i, 1],
    ['Spatial', /\bspatial\b/i, 1],
    ['Agent', /\bagents?\b|\bagentic\b/i, 1],
    ['VLM', /\bvision-language\b|\bvlms?\b/i, 1],
    ['Sports', /\bsports\b/i, 2],
    ['Reconstruction', /\breconstruction\b/i, 2],
    ['Rendering', /\brender(?:ing)?\b|\bgaussian\b|\b3dgs\b|\bnerf\b/i, 2],
    ['Avatar', /\bavatars?\b/i, 2],
    ['Efficiency', /\befficien(?:t|cy)\b/i, 2],
    ['Photography', /\bphotograph(?:y|ic)\b/i, 2],
    ['Motion', /\bmotion\b/i, 3],
    ['Diffusion', /\bdiffusion\b/i, 3],
    ['Interpolation', /\bframe interpolation\b/i, 3],
    ['Reasoning', /\breasoning\b/i, 3],
    ['Deblurring', /\bdeblurring\b/i, 3],
    ['NeRF', /\bnerf\b/i, 3]
  ];
  var words = topics.map(function (topic) {
    return { label: topic[0], tier: topic[2], count: titles.filter(function (title) { return topic[1].test(title); }).length };
  }).filter(function (word) { return word.count > 0; });
  if (!words.length) return;

  var svg = figure.querySelector('svg');
  var namespace = 'http://www.w3.org/2000/svg';
  var group = document.createElementNS(namespace, 'g');
  svg.appendChild(group);
  figure.hidden = false;
  figure.querySelector('figcaption').textContent = 'Keywords · ' + yearRange;
  figure.querySelector('svg > title').textContent = 'Research keywords · ' + yearRange;
  var visibleCount;

  // Closely packed, staggered slots preserve the silhouette without collisions.
  // Coordinates are [center x, center y, width, height, optional rotation].
  var positions = {
    '3DGS': [109, 133, 205, 66],
    'Spatial': [122, 70, 190, 50],
    'Agent': [266, 132, 132, 58],
    'VLM': [256, 70, 124, 50],
    'Rendering': [110, 22, 150, 32],
    'Avatar': [266, 24, 90, 32],
    'Reconstruction': [141, 187, 220, 30],
    'Sports': [295, 188, 79, 30],
    'Efficiency': [100, 220, 132, 30],
    'Photography': [254, 220, 160, 30],
    'Motion': [13, 67, 18, 54, -90],
    'Interpolation': [144, 252, 142, 22],
    'Diffusion': [264, 279, 100, 22],
    'Reasoning': [274, 253, 100, 22],
    'Deblurring': [121, 278, 92, 20],
    'NeRF': [13, 194, 18, 46, -90]
  };
  var maxCount = Math.max.apply(null, words.map(function (word) { return word.count; }));

  function draw(word) {
    var position = positions[word.label];
    var node = document.createElementNS(namespace, 'text');
    var prominence = word.count / maxCount;
    var size = word.tier === 1 ? 58 + 16 * prominence : word.tier === 2 ? 31 + 5 * prominence : 18 + 5 * prominence;
    var rotation = position[4] || 0;
    var width = rotation ? position[3] : position[2];
    var height = rotation ? position[2] : position[3];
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
    node.setAttribute('transform', 'translate(' + position[0] + ' ' + position[1] + ') rotate(' + rotation + ')');
    var tooltip = document.createElementNS(namespace, 'title');
    tooltip.textContent = word.label + ' · ' + word.count + (word.label === 'Rendering' ? ' related titles' : word.count === 1 ? ' paper' : ' papers') + ' · ' + yearRange;
    if (word.label === 'Rendering') tooltip.textContent += ' (rendering, Gaussian / 3DGS, NeRF)';
    node.appendChild(tooltip);
  }

  function render() {
    var displayWords = words.filter(function (word) { return figure.clientWidth >= 130 || word.tier < 3; });
    var nextCount = displayWords.length;
    if (visibleCount === nextCount) return;
    visibleCount = nextCount;
    group.replaceChildren();
    displayWords.forEach(draw);
    // Crop to the actual silhouette so hidden/absent terms leave no empty rim.
    var bounds = group.getBBox();
    svg.setAttribute('viewBox', [bounds.x - 8, bounds.y - 8, bounds.width + 16, bounds.height + 16].join(' '));
    figure.querySelector('desc').textContent = 'Number of public publication titles from ' + yearRange + ' mentioning each keyword (including preprints): ' + words.map(function (word) {
      return word.label + ': ' + word.count;
    }).join('; ') + '. Commented-out publications are excluded. Visual emphasis follows research priorities; the counts are title frequencies. 3DGS groups Gaussian and 3DGS mentions; Agent includes agentic; VLM includes vision-language and VLM mentions; Rendering groups rendering, Gaussian/3DGS, and NeRF mentions; Efficiency includes efficient and efficiency; Photography includes photography and photographic.' + (displayWords.length < words.length ? ' Only the primary and secondary research topics are shown in this compact view.' : '');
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
