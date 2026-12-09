---
layout: page
permalink: /blog/
title: blog
nav: true
nav_order: 2
years: [2026]
posts:
  - title: "Whitened momentum"
    year: 2026
    url: /whitened-momentum/
    preview: whiten_mom.png
  - title: "Scalable quasi-Newton method for deep learning"
    year: 2026
    url: /softserve/
    preview: softserve.svg
  - title: "PoLoRA: a preconditioned orthogonalized LoRA optimizer"
    year: 2026
    url: /polora/
    preview: polora_rank.png
---

<div class="blog-list">
  {%- for year in page.years %}
    <section class="blog-year" aria-labelledby="blog-year-{{ year }}">
      <h2 class="blog-year-heading" id="blog-year-{{ year }}">{{ year }}</h2>
      <ul class="blog-posts" role="list">
      {%- assign posts = page.posts | where: 'year', year %}
      {%- for post in posts %}
        {%- if post.url contains '://' -%}
          {%- assign post_href = post.url -%}
        {%- else -%}
          {%- assign post_href = post.url | relative_url -%}
        {%- endif -%}
        <li>
          <a class="blog-post-link" href="{{ post_href | escape }}" target="_self">
            {%- if post.preview %}
              {%- assign preview_src = post.preview %}
              {%- unless preview_src contains '://' %}
                {%- assign preview_src = preview_src | prepend: '/assets/img/publication_preview/' | relative_url %}
              {%- endunless %}
              <img class="blog-post-preview" src="{{ preview_src | escape }}" width="80" height="60" alt="">
            {%- endif %}
            <span class="blog-post-title">{{ post.title | escape }}</span>
          </a>
        </li>
      {%- endfor %}
      </ul>
    </section>
  {%- endfor %}
</div>
