import { sankey as sankeyGenerator, sankeyLinkHorizontal } from "d3-sankey";
import { select } from "d3-selection";
import { drag as d3Drag } from "d3-drag";
import "d3-transition";

import base from "../model/base.js";
import color from "../util/color.js";
import textWrap from "../util/textWrap.js";

export const SANKEY_ANNOTATION_HEIGHT = 48;

// sankey svg generator
export default function () {
  const $$ = {};

  /* Update Function */
  const sankey = function (context) {
    const selection = context.selection ? context.selection() : context;

    selection.each(function (datum) {
      const transition = context === selection ? null : context;

      const el = select(this),
        size = $$.size(datum),
        sankeyLink = sankeyLinkHorizontal();

      // map node data wrapper
      const nodesData = $$.nodes(datum).map((d, i) => {
        const key = $$.nodeKey(d, i);

        return {
          key: key,
          label: $$.nodeLabel(d, i, key),
          labelSide: $$.nodeLabelSide(d, size.width),
          icon: $$.nodeIcon(d, i),
          color: $$.nodeColor(d, i, key),
          draggableX: $$.nodeDraggableX(d, i),
          draggableY: $$.nodeDraggableY(d, i),
          preserveDragging: $$.nodePreserveDragging(d, i),
          wrapLength: $$.nodeLabelWrapLength(d, i),
          data: d,
          index: i,
        };
      });

      // map link data wrapper
      const linksData = $$.links(datum).map((d, i) => {
        let source = $$.linkSource(d, i),
          target = $$.linkTarget(d, i);

        if (typeof source !== "object")
          source = nodesData.find((node) => node.key === source);
        if (typeof target !== "object")
          target = nodesData.find((node) => node.key === target);

        const key = $$.linkKey(d, i, source.key, target.key);
        const annotation = $$.linkAnnotation(d, i);

        return {
          sourceKey: source.key,
          targetKey: target.key,
          key: key,
          keyTrim: key.replace(/ /g, ""),
          sourceColor: $$.linkSourceColor(d, i, source.color),
          targetColor: $$.linkTargetColor(d, i, target.color),
          annotation,
          value: annotation ? 0 : $$.linkValue(d, i),
          source: source,
          target: target,
          data: d,
          index: i,
        };
      });

      const flowLinks = linksData.filter((link) => !link.annotation);
      const layout = $$.sankey
        .size([size.width, size.height])
        .nodeId((d) => d.key)
        .nodes(nodesData)
        .links(flowLinks)();

      const nodeWidth = $$.sankey.nodeWidth();
      const iconSize = 14;
      const iconGap = 3;
      const annotations = linksData.filter((link) => link.annotation && link.source.value);
      const flowWidth = annotations.length ? Math.max(nodeWidth, size.width - 18) : size.width;
      const rowHeight = Math.min(SANKEY_ANNOTATION_HEIGHT, size.height / (annotations.length + 1));
      const graph = $$.sankey
        .size([flowWidth, size.height - annotations.length * rowHeight])
        .nodes(layout.nodes.filter((node) => node.value))
        .links(layout.links.filter((link) => link.value))();

      // Leave the payout outside D3's flow so it never adds another column or changes band widths.
      const drawnNodes = [...graph.nodes];
      for (const link of annotations) {
        const { source, target } = link;
        const y = source.y1 + rowHeight * 2 / 3;
        for (const node of drawnNodes) {
          if (node !== source && node.x0 === source.x0 && node.y0 >= source.y1) {
            node.y0 += rowHeight;
            node.y1 += rowHeight;
          }
        }
        link.target = {
          ...target,
          annotation: true,
          labelSide: "left",
          value: 0,
          x0: source.x0,
          y0: y,
          y1: y,
          draggableX: false,
          draggableY: false,
          preserveDragging: false,
        };
        drawnNodes.push(link.target);
      }

      drawnNodes.forEach((node) => {
        node.valueLabel = $$.nodeValueLabel(node.data, node.value);
      });
      const hasValueLabels = drawnNodes.some(hasValueLabel);

      // render link gradients
      let linkDefs = el.selectAll(".d2b-sankey-link-defs").data([graph.links]),
        linksDefsEnter = linkDefs
          .enter()
          .append("defs")
          .attr("class", "d2b-sankey-link-defs");

      linkDefs = linkDefs.merge(linksDefsEnter);

      let linkGradient = linkDefs.selectAll(".d2b-def-gradient").data(
          (d) => d,
          (d) => d.keyTrim,
        ),
        linkGradientEnter = linkGradient
          .enter()
          .append("linearGradient")
          .attr("class", "d2b-def-gradient"),
        linkGradientExit = linkGradient.exit();

      linkGradientEnter
        .append("stop")
        .attr("class", "d2b-gradient-from")
        .attr("offset", "0%");

      linkGradientEnter
        .append("stop")
        .attr("class", "d2b-gradient-to")
        .attr("offset", "100%");

      linkGradient = linkGradient.merge(linkGradientEnter);

      if (transition) {
        linkGradientExit = linkGradientExit.transition(transition);
        linkGradient = linkGradient.transition(transition);
      }

      linkGradientExit.remove();

      linkGradient.attr("id", (d) => d.keyTrim);

      linkGradient
        .select(".d2b-gradient-from")
        .attr("stop-color", (d) => d.sourceColor);

      linkGradient
        .select(".d2b-gradient-to")
        .attr("stop-color", (d) => d.targetColor);

      // render links
      let links = el.selectAll(".d2b-sankey-links").data([[...graph.links, ...annotations]]),
        linksEnter = links
          .enter()
          .append("g")
          .attr("class", "d2b-sankey-links");

      links = links.merge(linksEnter);

      let link = links.selectAll(".d2b-sankey-link").data(
          (d) => d,
          (d) => d.key,
        ),
        linkEnter = link.enter().append("g").attr("class", "d2b-sankey-link"),
        linkExit = link.exit();

      const linkStatic = (link = link.merge(linkEnter));

      if (transition) {
        link = link.transition(transition);
        linkExit = linkExit.transition(transition);
      }

      // render nodes
      let nodes = el.selectAll(".d2b-sankey-nodes").data([drawnNodes]),
        nodesEnter = nodes
          .enter()
          .append("g")
          .attr("class", "d2b-sankey-nodes");

      nodes = nodes.merge(nodesEnter);

      let node = nodes.selectAll(".d2b-sankey-node").data(
          (d) => d,
          (d) => d.key,
        ),
        nodeEnter = node.enter().append("g").attr("class", "d2b-sankey-node"),
        nodeExit = node.exit();

      const nodeStatic = (node = node.merge(nodeEnter));

      if (transition) {
        node = node.transition(transition);
        nodeExit = nodeExit.transition(transition);
      }

      // setup node dragging and preserve previous dragging
      node.each(function (d) {
        if (d.draggableX || d.draggableY) {
          const nodeElement = this;
          select(this)
            .classed("d2b-draggable", true)
            .call(
              d3Drag().on("drag", function (event) {
                drag(event, d, nodeElement);
              }),
            );
        } else {
          select(this).classed("d2b-draggable", false).on(".drag", null);
        }

        if (d.preserveDragging) {
          if (this.__dragX0 !== undefined) {
            d.x0 = this.__dragX0 * flowWidth;
            d.x1 = d.x0 + nodeWidth;
          }

          if (this.__dragY0 !== undefined) {
            const height = d.y1 - d.y0;
            d.y0 = this.__dragY0 * size.height;
            d.y1 = d.y0 + height;
          }
        }
      });

      $$.sankey.update(graph);

      linkEnter
        .style("opacity", 0)
        .append("path")
        .attr("class", "d2b-sankey-link-band")
        .attr("d", linkPath)
        .style("stroke", (d) => d.annotation ? d.targetColor : `url(#${d.keyTrim})`)
        .style("stroke-width", (d) => `${d.annotation ? 1.5 : d.width}px`);

      linkExit.style("opacity", 0).remove();

      nodeEnter
        .attr("transform", (d) => `translate(${d.x0}, ${d.y0})`)
        .style("opacity", 0);

      nodeEnter
        .append("rect")
        .attr("width", Math.max(0, nodeWidth))
        .attr("height", (d) => Math.max(0, d.y1 - d.y0));

      nodeEnter.append("text").attr("x", labelX).attr("y", labelY);

      nodeExit.style("opacity", 0).remove();

      updater(transition);

      function labelX(d) {
        const gap = hasValueLabels ? 7 : 5;
        return labelAfterNode(d) ? nodeWidth + gap + (d.icon ? iconSize + iconGap : 0) : -gap;
      }

      function hasValueLabel(d) {
        return d.valueLabel !== null &&
          d.valueLabel !== undefined && d.valueLabel !== "";
      }

      function labelAfterNode(d) {
        return d.labelSide ? d.labelSide === "right" : d.x0 < flowWidth / 2;
      }

      function labelY(d) {
        return (hasValueLabels ? -2 : 5) + Math.max(0, d.y1 - d.y0) / 2;
      }

      function linkPath(d) {
        if (!d.annotation) return sankeyLink(d);
        const { source, target } = d;
        const startY = (source.y0 + source.y1) / 2;
        const bendX = Math.min(size.width, Math.max(source.x1, target.x0) + 16);
        return `M${source.x1},${startY} C${bendX},${startY} ${bendX},${target.y0} ${target.x0},${target.y0}`;
      }

      function drag(event, d, nodeElement) {
        if (d.draggableX) {
          d.x0 = Math.max(0, Math.min(flowWidth - nodeWidth, d.x0 + event.dx));
          d.x1 = d.x0 + nodeWidth;
          nodeElement.__dragX0 = d.x0 / flowWidth; // save drag position as a percent of the width
        }
        if (d.draggableY) {
          const height = d.y1 - d.y0;
          d.y0 = Math.max(
            0,
            Math.min(size.height - (d.y1 - d.y0), d.y0 + event.dy),
          );
          d.y1 = d.y0 + height;
          nodeElement.__dragY0 = d.y0 / size.height; // save drag position as a percent of the height
        }
        $$.sankey.update(graph);
        updater();
        selection.dispatch("chart-updated", { bubbles: true });
      }

      // set attributes on defined nodes and links
      function updater(transition = false) {
        nodeStatic.classed("d2b-sankey-node--annotation", (d) => d.annotation);
        nodeStatic
          .select("text")
          .attr("x", labelX)
          .attr("y", labelY)
          .attr("direction", (d) => d.icon || d.labelSide ? "ltr" : null)
          .classed("d2b-text-anchor-end", (d) => !labelAfterNode(d))
          .call(
            textWrap,
            function (d) {
              return d.label;
            },
            function (d) {
              return d.wrapLength;
            },
            "middle",
          );

        nodeStatic
          .selectAll(".d2b-sankey-node-value")
          .data((d) => hasValueLabel(d) ? [d] : [])
          .join("text")
          .attr("class", "d2b-sankey-node-value")
          .classed("d2b-text-anchor-end", (d) => !labelAfterNode(d))
          .attr("x", labelX)
          .attr("y", (d) => Math.max(0, d.y1 - d.y0) / 2 + 13)
          .text((d) => d.valueLabel);

        const icons = nodeStatic
          .selectAll(".d2b-sankey-node-icon")
          .data((d) => d.icon ? [d] : [])
          .join("svg")
          .attr("class", "d2b-sankey-node-icon")
          .classed("d2b-sankey-node-icon--avatar", (d) => Boolean(d.icon.image))
          .attr("aria-hidden", "true")
          .attr("viewBox", "0 0 16 16")
          .attr("width", iconSize)
          .attr("height", iconSize)
          .each(function () {
            const title = this.parentNode.querySelector("text");
            const box = title.getBBox?.();
            select(this)
              .attr("x", (box?.x ?? +title.getAttribute("x")) - iconSize - iconGap)
              .attr("y", box ? box.y + (box.height - iconSize) / 2 : +title.getAttribute("y") - 11);
          });

        icons.selectAll("path")
          .data((d) => d.icon.path ? [d.icon.path] : [])
          .join("path")
          .attr("d", (path) => path)
          .attr("fill", "none")
          .attr("stroke", "currentColor")
          .attr("stroke-width", 1.8)
          .attr("stroke-linecap", "round")
          .attr("stroke-linejoin", "round");

        icons.selectAll("image")
          .data((d) => typeof d.icon === "string" || d.icon.image ? [d.icon] : [])
          .join("image")
          .attr("href", (icon) => icon.image ?? icon)
          .attr("preserveAspectRatio", (icon) => icon.image ? "xMidYMid slice" : null)
          .classed("hover-scale no-inv", (icon) => Boolean(icon.image))
          .attr("width", 16)
          .attr("height", 16);

        linkStatic
          .classed("d2b-sankey-link--annotation", (d) => d.annotation)
          .selectAll(".d2b-sankey-link-arrow")
          .data((d) => d.annotation ? [d] : [])
          .join("path")
          .attr("class", "d2b-sankey-link-arrow")
          .attr("aria-hidden", "true")
          .attr("d", (d) => {
            const { x0: x, y0: y } = d.target;
            return `M${x + 5},${y - 3} L${x},${y} ${x + 5},${y + 3}`;
          })
          .style("stroke", (d) => d.targetColor)
          .style("stroke-width", "1.5px");

        const l = transition ? link : linkStatic,
          n = transition ? node : nodeStatic;

        l.style("opacity", 1)
          .select(".d2b-sankey-link-band")
          .attr("d", linkPath)
          .style("stroke", (d) => d.annotation ? d.targetColor : `url(#${d.keyTrim})`)
          .style("stroke-width", (d) => `${d.annotation ? 1.5 : d.width}px`)
          .style("stroke-dasharray", (d) => d.annotation ? "4 3" : null);

        // fix for rectangular link gradients
        l.each(function (d) {
          const l = select(this);

          // special case draw a rect
          if (!d.annotation && Math.abs(d.y1 - d.y0) < 0.00001) {
            let rect = l.selectAll("rect").data([d]),
              rectEnter = rect.enter().append("rect"),
              width = d.target.x0 - d.source.x1;

            rect = rect.merge(rectEnter);

            if (transition) rect = rect.transition(transition);

            rect
              .attr("x", d.source.x1 + Math.min(0, width))
              .attr("y", d.y0 - d.width / 2)
              .attr("height", Math.max(0, d.width))
              .attr("width", Math.abs(d.target.x0 - d.source.x1))
              .style("fill", `url(#${d.keyTrim})`);

            l.select(".d2b-sankey-link-band").style("display", "none");
          } else {
            l.select("rect").remove();
            l.select(".d2b-sankey-link-band").style("display", "");
          }
        });

        n.attr("transform", (d) => `translate(${d.x0}, ${d.y0})`).style(
          "opacity",
          1,
        );

        n.select("rect")
          .attr("width", Math.max(0, nodeWidth))
          .attr("height", (d) => Math.max(0, d.y1 - d.y0))
          .style("fill", (d) => d.color);

        n.select("text").attr("x", labelX).attr("y", labelY);
      }
    });

    selection.dispatch("svg-sankey-updated", { bubbles: true });

    return sankey;
  };

  /* Inherit from base model */
  base(sankey, $$)
    .addProp("sankey", sankeyGenerator())
    .addPropFunctor("size", { width: 960, height: 500 })
    .addPropFunctor("nodes", (d) => d.nodes)
    .addPropFunctor("nodeKey", (d) => d.name)
    .addPropFunctor("nodeLabel", (d, i, key) => key)
    .addPropFunctor("nodeLabelSide", null)
    .addPropFunctor("nodeIcon", null)
    .addPropFunctor("nodeValueLabel", null)
    .addPropFunctor("nodeLabelWrapLength", Infinity)
    .addPropFunctor("nodeDraggableX", false)
    .addPropFunctor("nodeDraggableY", false)
    .addPropFunctor("nodePreserveDragging", true)
    .addPropFunctor("nodeColor", (d, i, key) => color(key))
    .addPropFunctor("links", (d) => d.links)
    .addPropFunctor("linkSource", (d) => d.source)
    .addPropFunctor("linkSourceColor", (d, i, sourceColor) => {
      return sourceColor;
    })
    .addPropFunctor("linkTarget", (d) => d.target)
    .addPropFunctor("linkTargetColor", (d, i, targetColor) => {
      return targetColor;
    })
    .addPropFunctor("linkAnnotation", false)
    .addPropFunctor("linkKey", (d, i, sourceKey, targetKey) => {
      return `${sourceKey}-${targetKey}`;
    })
    .addPropFunctor("linkValue", (d) => d.value);

  return sankey;
}
