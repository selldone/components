<!--
  - Copyright (c) 2026. Selldone® Business OS™
  -
  - Author: M.Pajuhaan
  - Web: https://selldone.com
  - ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  -
  - All rights reserved. In the weave of time, where traditions and innovations intermingle, this content was crafted.
  - From the essence of thought, through the corridors of creativity, each word, and sentiment has been molded.
  - Not just to exist, but to inspire. Like an artist's stroke or a sculptor's chisel, every nuance is deliberate.
  - Our journey is not just about reaching a destination, but about creating a masterpiece.
  - Tread carefully, for you're treading on dreams.
  -->

<!--
  The capacity calendar of a service. It shows what is left in each night, day or hour and turns a selection
  into draft commands for the parent: `apply` changes or resets exceptions, `block` blocks or reopens dates.
  Mode `dates` is the plain block-dates calendar used while capacity tracking is off.
-->
<template>
  <section
    ref="root"
    class="sd-modern-widget b-service-planner"
    :class="{ 'b-service-planner--narrow': narrow }"
    @click.capture="notePointer"
    :aria-busy="state === 'loading'"
  >
    <header class="b-service-planner__head">
      <div class="b-service-planner__title">
        <v-icon icon="calendar_today" size="18" aria-hidden="true" />
        <div>
          <h2>{{ heading }}</h2>
          <p>{{ subheading }}</p>
        </div>
      </div>
      <div class="b-service-planner__tools">
        <div v-if="hasViews" class="b-service-planner__segmented" role="group" :aria-label="p('view')">
          <button
            v-for="option in ['timeline', 'month']"
            :key="option"
            type="button"
            :aria-pressed="view === option"
            @click="setView(option)"
          >{{ p(option) }}</button>
        </div>
        <span class="b-service-planner__nav">
          <button type="button" class="sd-modern-icon-button" :aria-label="p('prev_period')" :title="p('prev_period')" :disabled="!canGoBack" @click="move(-1)">
            <v-icon :icon="rtl ? 'chevron_right' : 'chevron_left'" size="18" aria-hidden="true" />
          </button>
          <span class="b-service-planner__period" aria-live="polite">{{ periodLabel }}</span>
          <button type="button" class="sd-modern-icon-button" :aria-label="p('next_period')" :title="p('next_period')" @click="move(1)">
            <v-icon :icon="rtl ? 'chevron_left' : 'chevron_right'" size="18" aria-hidden="true" />
          </button>
          <button type="button" class="b-service-planner__button b-service-planner__button--small" :disabled="atToday" @click="goToday">{{ p('today_button') }}</button>
        </span>
      </div>
    </header>

    <!-- ━━━━━━━━━━━━━━━━ 🔒 Blocked dates only (capacity off) ━━━━━━━━━━━━━━━━ -->
    <div v-if="mode === 'dates'" class="b-service-planner__dates">
      <div class="b-service-planner__dates-main">
        <div class="b-service-planner__months">
          <div v-for="month in months" :key="month.start" class="b-service-planner__month">
            <div class="b-service-planner__month-title">{{ month.title }}</div>
            <div class="b-service-planner__month-grid" role="grid" :aria-label="month.title" @keydown="onGridKey">
              <span v-for="(name, index) in weekdayNames" :key="index" class="b-service-planner__weekday b-service-planner__weekday--center" role="columnheader">{{ name }}</span>
              <span v-for="blank in month.leading" :key="'blank-' + blank" aria-hidden="true"></span>
              <button
                v-for="(date, index) in month.dates"
                :key="date"
                type="button"
                class="b-service-planner__day"
                :class="{
                  'b-service-planner__day--blocked': blockedSet.has(date),
                  'b-service-planner__day--selected': inDateSelection(date),
                  'b-service-planner__day--rest': !openOn(date),
                }"
                :data-cell="month.start + ':0:' + index"
                :data-date="date"
                :tabindex="entryFor(month.start) === index ? 0 : -1"
                :disabled="date < today || !editable"
                :aria-pressed="inDateSelection(date)"
                :aria-label="dateCellLabel(date)"
                @click="pickDate(date)"
              >
                <span class="b-service-planner__num" :class="{ 'b-service-planner__num--today': date === today }">{{ dayNumber(date) }}</span>
                <v-icon v-if="blockedSet.has(date)" class="b-service-planner__lock" icon="lock" size="11" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
        <div class="b-service-planner__legend b-service-planner__legend--dates">
          <span><span class="b-service-planner__swatch b-service-planner__swatch--open" aria-hidden="true"></span>{{ p('legend_available') }}</span>
          <span><v-icon icon="lock" size="14" aria-hidden="true" />{{ p('legend_blocked_short') }}</span>
          <span><span class="b-service-planner__swatch b-service-planner__swatch--selected" aria-hidden="true"></span>{{ p('legend_selected') }}</span>
          <span>{{ p('range_hint') }}</span>
        </div>
      </div>
      <aside class="b-service-planner__aside">
        <div role="status">
          <h3>{{ selection ? sr('availability.selected_title') : sr('availability.select_title') }}</h3>
          <template v-if="selection">
            <div class="b-service-planner__aside-range">{{ rangeLabel(selection.first, selection.last, false) }}</div>
            <p>{{ datesSummary }}</p>
          </template>
          <p v-else>{{ p('range_hint') }}</p>
        </div>
        <div v-if="editable" class="b-service-planner__aside-actions">
          <button
            type="button"
            class="b-service-planner__button"
            :class="{ 'b-service-planner__button--primary': !!selection && selectedBlocked < selectionDates.length }"
            :disabled="!selection || selectedBlocked === selectionDates.length"
            @click="blockSelection(true)"
          ><v-icon icon="lock" size="17" aria-hidden="true" />{{ p('block_count', {}, selectionDates.length) }}</button>
          <button
            type="button"
            class="b-service-planner__button"
            :disabled="!selectedBlocked"
            @click="blockSelection(false)"
          ><v-icon icon="lock_open" size="17" aria-hidden="true" />{{ sr('availability.reopen_dates') }}</button>
          <button v-if="selection" type="button" class="b-service-planner__text b-service-planner__text--ink" @click="clearSelection">{{ sr('clear_selection') }}</button>
        </div>
        <slot name="aside" />
      </aside>
    </div>

    <template v-else>
      <!-- ━━━━━━━━━━━━━━━━ ⚠️ Lookup failed ━━━━━━━━━━━━━━━━ -->
      <div v-if="state === 'failed'" class="b-service-planner__failed" role="alert">
        <v-icon icon="refresh" size="22" aria-hidden="true" />
        <h3>{{ p('failed_title') }}</h3>
        <p>{{ p('failed_help') }}</p>
        <button type="button" class="b-service-planner__button" @click="$emit('refresh')">
          <v-icon icon="refresh" size="17" aria-hidden="true" />{{ p('try_again') }}
        </button>
      </div>

      <template v-else>
        <!-- ━━━━━━━━━━━━━━━━ 🧩 Type chips (month view) ━━━━━━━━━━━━━━━━ -->
        <div v-if="mode === 'rooms' && view === 'month' && rooms.length" class="b-service-planner__chips" role="radiogroup" :aria-label="p(rental ? 'type_rental' : 'type_room')">
          <button
            v-for="(room, index) in rooms"
            :key="room.id"
            type="button"
            role="radio"
            :aria-checked="chipRoom?.id === room.id"
            @click="pickChip(room.id)"
          >
            <span class="b-service-planner__marker" :style="{ background: color(index) }" aria-hidden="true"></span>
            {{ typeName(room, index) }}
            <span class="b-service-planner__muted">{{ p('chip_' + unit, { count: n(units(room.capacity)) }) }}</span>
          </button>
        </div>

        <!-- ━━━━━━━━━━━━━━━━ ✏️ Selection bar ━━━━━━━━━━━━━━━━ -->
        <div v-if="selection && editable" class="b-service-planner__bar" role="region" :aria-label="p('selection')">
          <div class="b-service-planner__bar-what">
            <span v-if="barColor" class="b-service-planner__marker b-service-planner__marker--tall" :style="{ background: barColor }" aria-hidden="true"></span>
            <v-icon v-else icon="calendar_today" size="20" class="b-service-planner__bar-icon" aria-hidden="true" />
            <div>
              <div class="b-service-planner__bar-name">{{ barName }}</div>
              <div class="b-service-planner__bar-range">{{ barRange }} <span>· {{ barCount }}</span></div>
            </div>
          </div>
          <template v-if="selection.type === 'cells' && !narrow">
            <label class="b-service-planner__field">
              <span>{{ sr('capacity.' + (unit === 'night' ? 'first_night' : 'first_day')) }}</span>
              <span class="b-service-planner__box b-service-planner__box--date">
                {{ boxDate(selection.first) }}
                <input v-if="gregorian" type="date" :value="selection.first" :min="today" :max="selection.last" @change="setFirst($event.target.value)" @click="openPicker">
              </span>
            </label>
            <label class="b-service-planner__field">
              <span>{{ sr('capacity.' + (unit === 'night' ? 'last_night' : 'last_day')) }}</span>
              <span class="b-service-planner__box b-service-planner__box--date">
                {{ boxDate(selection.last) }}
                <input v-if="gregorian" type="date" :value="selection.last" :min="selection.first" @change="setLast($event.target.value)" @click="openPicker">
              </span>
            </label>
          </template>
          <template v-if="selection.type === 'hours' && mode === 'appointment'">
            <label class="b-service-planner__field">
              <span>{{ sr('capacity.date') }}</span>
              <span class="b-service-planner__box b-service-planner__box--date">
                {{ boxDate(selection.date) }}
                <input v-if="gregorian" type="date" :value="selection.date" :min="today" @change="setHourDate($event.target.value)" @click="openPicker">
              </span>
            </label>
            <label class="b-service-planner__field">
              <span>{{ sr('capacity.hour') }}</span>
              <span class="b-service-planner__box b-service-planner__box--select">
                <select :value="selection.first" @change="setStartHour(Number($event.target.value))">
                  <option v-for="hour in offered(selection.date)" :key="hour" :value="hour">{{ clock(hour) }}</option>
                </select>
                <v-icon icon="expand_more" size="15" aria-hidden="true" />
              </span>
            </label>
          </template>
          <label v-if="selection.type !== 'dates'" class="b-service-planner__field">
            <span>{{ amountLabel }}</span>
            <b-product-service-stepper v-model="amount" small :label="amountLabel" :max="maxUnits" />
          </label>
          <div class="b-service-planner__bar-actions">
            <template v-if="selection.type === 'dates'">
              <button
                type="button"
                class="b-service-planner__button b-service-planner__button--small"
                :class="{ 'b-service-planner__button--primary': selectedBlocked < selectionDates.length }"
                :disabled="selectedBlocked === selectionDates.length"
                @click="blockSelection(true)"
              ><v-icon icon="lock" size="17" aria-hidden="true" />{{ p('block_count', {}, selectionDates.length) }}</button>
              <button type="button" class="b-service-planner__button b-service-planner__button--small" :disabled="!selectedBlocked" @click="blockSelection(false)">
                <v-icon icon="lock_open" size="17" aria-hidden="true" />{{ sr('availability.reopen_dates') }}
              </button>
            </template>
            <template v-else>
              <button
                type="button"
                class="b-service-planner__button b-service-planner__button--small"
                :class="{ 'b-service-planner__button--primary': canApply }"
                :disabled="!canApply"
                @click="apply(Number(amount))"
              ><v-icon icon="check" size="17" aria-hidden="true" />{{ applyLabel }}</button>
              <button type="button" class="b-service-planner__button b-service-planner__button--small" :disabled="!canClose" @click="apply(0)">{{ closeLabel }}</button>
              <button v-if="selectionHasException" type="button" class="b-service-planner__button b-service-planner__button--small" @click="apply(null)">
                {{ p('reset', { count: n(defaultUnits) }) }}
              </button>
              <button v-if="selection.type === 'cells' && (rental || view === 'month')" type="button" class="b-service-planner__button b-service-planner__button--small" :disabled="selectedBlocked === selectionDates.length" @click="blockSelection(true)">
                <v-icon icon="lock" size="17" aria-hidden="true" />{{ p('block_count', {}, selectionDates.length) }}
              </button>
            </template>
            <button type="button" class="sd-modern-icon-button b-service-planner__clear" :aria-label="sr('clear_selection')" :title="sr('clear_selection')" @click="clearSelection">
              <v-icon icon="close" size="17" aria-hidden="true" />
            </button>
          </div>
        </div>
        <div v-else-if="editable" class="b-service-planner__hint">
          <v-icon icon="touch_app" size="17" aria-hidden="true" />{{ emptyHint }}
        </div>

        <!-- ━━━━━━━━━━━━━━━━ 📅 Timeline: types × dates ━━━━━━━━━━━━━━━━ -->
        <div v-if="mode === 'rooms' && view === 'timeline'" class="b-service-planner__scroll">
          <div class="b-service-planner__timeline" :style="{ '--days': timelineDays.length }" role="grid" :aria-label="p('cal_title')" @keydown="onGridKey">
            <div class="b-service-planner__months-row" aria-hidden="true">
              <span></span>
              <span v-for="(span, index) in monthSpans" :key="span.key" :style="{ gridColumn: 'span ' + span.count }" :class="{ 'b-service-planner__month-split': index > 0 }">{{ span.label }}</span>
            </div>
            <div class="b-service-planner__row b-service-planner__row--head" role="row">
              <span class="b-service-planner__cap" role="columnheader">{{ p(rental ? 'type_rental' : 'type_room') }}</span>
              <button
                v-for="(date, index) in timelineDays"
                :key="date"
                type="button"
                role="columnheader"
                class="b-service-planner__date"
                :class="{ 'b-service-planner__date--weekend': weekend(date), 'b-service-planner__date--selected': inHeaderSelection(date) }"
                :data-cell="'timeline:0:' + index"
                :tabindex="entryFor('timeline') === 'h' + index ? 0 : -1"
                :disabled="!editable"
                :aria-label="dateCellLabel(date)"
                :aria-pressed="inHeaderSelection(date)"
                @click="pickDate(date)"
              >
                <span class="b-service-planner__date-week">
                  <v-icon v-if="blockedSet.has(date)" icon="lock" size="11" aria-hidden="true" />
                  <template v-else>{{ weekdayNarrow(date) }}</template>
                </span>
                <span class="b-service-planner__num" :class="{ 'b-service-planner__num--today': date === today && !inHeaderSelection(date) }">{{ dayNumber(date) }}</span>
              </button>
            </div>
            <div v-for="(row, rowIndex) in timelineRows" :key="row.room.id" class="b-service-planner__row" :class="{ 'b-service-planner__row--first': rowIndex === 0 }" role="row">
              <div class="b-service-planner__type" role="rowheader">
                <span class="b-service-planner__marker b-service-planner__marker--row" :style="{ background: row.color }" aria-hidden="true"></span>
                <span><b>{{ row.name }}</b><small>{{ row.sub }}</small></span>
              </div>
              <button
                v-for="(cell, index) in row.cells"
                :key="cell.date"
                type="button"
                role="gridcell"
                class="b-service-planner__cell"
                :class="cellClasses(cell, inCellSelection(row.room.id, cell.date))"
                :data-cell="'timeline:' + (rowIndex + 1) + ':' + index"
                :tabindex="entryFor('timeline') === rowIndex + ':' + index ? 0 : -1"
                :disabled="!editable"
                :aria-selected="inCellSelection(row.room.id, cell.date)"
                :aria-label="cellLabel(row.name, cell)"
                @click="pickCell(row.room.id, cell.date)"
              >
                <span v-if="cell.exc || cell.draft" class="b-service-planner__flag" :class="{ 'b-service-planner__flag--draft': cell.draft }" aria-hidden="true"></span>
                <template v-if="!cell.blocked">{{ cell.limit <= 0 ? '–' : n(cell.left) }}</template>
              </button>
            </div>
          </div>
        </div>

        <!-- ━━━━━━━━━━━━━━━━ 🗓️ Month view: one type ━━━━━━━━━━━━━━━━ -->
        <div v-else-if="mode === 'rooms' && chipRoom" class="b-service-planner__months">
          <div v-for="month in months" :key="month.start" class="b-service-planner__month">
            <div class="b-service-planner__month-title">{{ month.title }}</div>
            <div class="b-service-planner__month-grid b-service-planner__month-grid--capacity" role="grid" :aria-label="month.title" @keydown="onGridKey">
              <span v-for="(name, index) in weekdayNames" :key="index" class="b-service-planner__weekday" role="columnheader">{{ name }}</span>
              <span v-for="blank in month.leading" :key="'blank-' + blank" aria-hidden="true"></span>
              <button
                v-for="(date, index) in month.dates"
                :key="date"
                type="button"
                role="gridcell"
                class="b-service-planner__mday"
                :class="date < today ? 'b-service-planner__mday--past' : cellClasses(monthCell(date), inCellSelection(chipRoom.id, date))"
                :data-cell="month.start + ':0:' + index"
                :tabindex="entryFor(month.start) === index ? 0 : -1"
                :disabled="date < today || !editable"
                :aria-selected="inCellSelection(chipRoom.id, date)"
                :aria-label="date < today ? longDate(date) : cellLabel(typeName(chipRoom, chipIndex), monthCell(date))"
                @click="pickCell(chipRoom.id, date)"
              >
                <span class="b-service-planner__num" :class="{ 'b-service-planner__num--today': date === today }">{{ dayNumber(date) }}</span>
                <template v-if="date >= today">
                  <v-icon v-if="monthCell(date).blocked" class="b-service-planner__lock" icon="lock" size="11" aria-hidden="true" />
                  <span v-else-if="monthCell(date).limit <= 0" class="b-service-planner__mday-text">{{ p('closed') }}</span>
                  <span v-else class="b-service-planner__mday-text"><b>{{ n(monthCell(date).left) }}</b>{{ narrow ? '' : ' ' + p('of_total_left', { total: n(monthCell(date).limit) }) }}</span>
                  <span v-if="!monthCell(date).blocked && (monthCell(date).exc || monthCell(date).draft)" class="b-service-planner__flag b-service-planner__flag--month" :class="{ 'b-service-planner__flag--draft': monthCell(date).draft }" aria-hidden="true"></span>
                </template>
              </button>
            </div>
          </div>
        </div>

        <!-- ━━━━━━━━━━━━━━━━ ⏰ Week: hours × dates (appointments) ━━━━━━━━━━━━━━━━ -->
        <div v-else-if="mode === 'appointment'" class="b-service-planner__scroll">
          <p v-if="!weekHours.length" class="b-service-planner__none">{{ p('no_hours') }}</p>
          <div v-else class="b-service-planner__week" role="grid" :aria-label="p('cal_title')" @keydown="onGridKey">
            <div class="b-service-planner__week-row b-service-planner__week-row--head" role="row">
              <span></span>
              <button
                v-for="(date, index) in weekDays"
                :key="date"
                type="button"
                role="columnheader"
                class="b-service-planner__date b-service-planner__date--week"
                :class="{ 'b-service-planner__date--selected': inHeaderSelection(date) }"
                :data-cell="'week:0:' + index"
                :tabindex="entryFor('week') === 'h' + index ? 0 : -1"
                :disabled="!editable"
                :aria-label="dateCellLabel(date)"
                :aria-pressed="inHeaderSelection(date)"
                @click="pickDate(date)"
              >
                <span class="b-service-planner__date-week"><v-icon v-if="blockedSet.has(date)" icon="lock" size="11" aria-hidden="true" />{{ weekdayShort(date) }}</span>
                <span class="b-service-planner__num" :class="{ 'b-service-planner__num--today': date === today && !inHeaderSelection(date) }">{{ shortDay(date) }}</span>
              </button>
            </div>
            <div v-for="(hour, rowIndex) in weekHours" :key="hour" class="b-service-planner__week-row" role="row">
              <span class="b-service-planner__hour" role="rowheader">{{ clock(hour) }}</span>
              <template v-for="(date, index) in weekDays" :key="date">
                <span v-if="slotCell(date, hour).off" class="b-service-planner__off" role="gridcell" :aria-label="p('legend_off')"><span aria-hidden="true"></span></span>
                <button
                  v-else
                  type="button"
                  role="gridcell"
                  class="b-service-planner__cell b-service-planner__cell--slot"
                  :class="cellClasses(slotCell(date, hour), inHourSelection(null, date, hour))"
                  :data-cell="'week:' + (rowIndex + 1) + ':' + index"
                  :tabindex="entryFor('week') === rowIndex + ':' + index ? 0 : -1"
                  :disabled="!editable"
                  :aria-selected="inHourSelection(null, date, hour)"
                  :aria-label="cellLabel(clock(hour), slotCell(date, hour))"
                  @click="pickHour(null, date, hour)"
                >
                  <span v-if="slotCell(date, hour).exc || slotCell(date, hour).draft" class="b-service-planner__flag" :class="{ 'b-service-planner__flag--draft': slotCell(date, hour).draft }" aria-hidden="true"></span>
                  <template v-if="!slotCell(date, hour).blocked">{{ slotCell(date, hour).limit <= 0 ? '–' : n(slotCell(date, hour).left) }}</template>
                </button>
              </template>
            </div>
          </div>
        </div>

        <!-- ━━━━━━━━━━━━━━━━ Legend ━━━━━━━━━━━━━━━━ -->
        <div class="b-service-planner__legend">
          <div>
            <span><span class="b-service-planner__swatch b-service-planner__swatch--free" aria-hidden="true"></span>{{ p('legend_free') }}</span>
            <span><span class="b-service-planner__swatch b-service-planner__swatch--busy" aria-hidden="true"></span>{{ p('legend_part') }}</span>
            <span><span class="b-service-planner__swatch b-service-planner__swatch--full" aria-hidden="true"></span>{{ p('legend_full') }}</span>
            <span><span class="b-service-planner__swatch b-service-planner__swatch--closed" aria-hidden="true"></span>{{ p('legend_closed') }}</span>
            <span><v-icon icon="lock" size="14" aria-hidden="true" />{{ p('legend_blocked') }}</span>
            <span><span class="b-service-planner__dot" aria-hidden="true"></span>{{ p('legend_exception') }}</span>
            <span v-if="hasDraft"><span class="b-service-planner__dot b-service-planner__dot--draft" aria-hidden="true"></span>{{ p('legend_unsaved') }}</span>
            <span v-if="mode === 'appointment'"><span class="b-service-planner__dot b-service-planner__dot--off" aria-hidden="true"></span>{{ p('legend_off') }}</span>
            <span>{{ p('legend_note_' + (mode === 'appointment' ? 'place' : unit)) }}</span>
          </div>
          <span v-if="!narrow" class="b-service-planner__updated">
            <template v-if="updatedAt">{{ p('updated', { time: updatedTime }) }}</template>
            <button type="button" class="b-service-planner__text b-service-planner__text--ink" :disabled="state === 'loading'" @click="$emit('refresh')">
              <v-icon icon="refresh" size="16" aria-hidden="true" />{{ p('refresh') }}
            </button>
          </span>
        </div>

        <!-- ━━━━━━━━━━━━━━━━ ⏱️ Hour by hour (hourly rentals) ━━━━━━━━━━━━━━━━ -->
        <template v-if="mode === 'rooms' && unit === 'hour' && rooms.length">
          <hr class="b-service-planner__rule">
          <div class="b-service-planner__group">
            <div>
              <h3>{{ p('hour_by_hour', { date: shortDate(hourDate) }) }}</h3>
              <p>{{ p('hour_by_hour_help', { open: clock(slots[0] - 1), close: clock(slots.at(-1)), zone: timezone || 'UTC' }) }}</p>
            </div>
            <span class="b-service-planner__nav">
              <button type="button" class="sd-modern-icon-button" :aria-label="p('prev_day')" :title="p('prev_day')" :disabled="hourDate <= today" @click="moveHourDate(-1)">
                <v-icon :icon="rtl ? 'chevron_right' : 'chevron_left'" size="18" aria-hidden="true" />
              </button>
              <span class="b-service-planner__period">{{ shortDate(hourDate) }}</span>
              <button type="button" class="sd-modern-icon-button" :aria-label="p('next_day')" :title="p('next_day')" @click="moveHourDate(1)">
                <v-icon :icon="rtl ? 'chevron_left' : 'chevron_right'" size="18" aria-hidden="true" />
              </button>
            </span>
          </div>
          <div class="b-service-planner__scroll">
            <div class="b-service-planner__hours" :style="{ '--slots': slots.length }" role="grid" :aria-label="p('hour_by_hour', { date: shortDate(hourDate) })" @keydown="onGridKey">
              <div class="b-service-planner__row b-service-planner__row--head" role="row">
                <span class="b-service-planner__cap" role="columnheader">{{ p('type_rental') }}</span>
                <span v-for="hour in slots" :key="hour" class="b-service-planner__slot" role="columnheader">{{ slotLabel(hour) }}</span>
              </div>
              <div v-for="(row, rowIndex) in hourRows" :key="row.room.id" class="b-service-planner__row" role="row">
                <div class="b-service-planner__type" role="rowheader">
                  <span class="b-service-planner__marker b-service-planner__marker--row" :style="{ background: row.color }" aria-hidden="true"></span>
                  <span><b>{{ row.name }}</b><small>{{ p('at_once', { count: n(units(row.room.capacity)) }) }}</small></span>
                </div>
                <button
                  v-for="(cell, index) in row.cells"
                  :key="cell.hour"
                  type="button"
                  role="gridcell"
                  class="b-service-planner__cell b-service-planner__cell--hour"
                  :class="cellClasses(cell, inHourSelection(row.room.id, hourDate, cell.hour))"
                  :data-cell="'hours:' + rowIndex + ':' + index"
                  :tabindex="entryFor('hours') === rowIndex + ':' + index ? 0 : -1"
                  :disabled="!editable || cell.blocked"
                  :aria-selected="inHourSelection(row.room.id, hourDate, cell.hour)"
                  :aria-label="cellLabel(row.name + ' · ' + slotLabel(cell.hour), cell)"
                  @click="pickHour(row.room.id, hourDate, cell.hour)"
                >
                  <span v-if="cell.exc || cell.draft" class="b-service-planner__flag" :class="{ 'b-service-planner__flag--draft': cell.draft }" aria-hidden="true"></span>
                  <template v-if="!cell.blocked">
                    {{ cell.limit <= 0 ? '–' : n(cell.left) }}<small v-if="cell.limit > 0">/{{ n(cell.limit) }}</small>
                  </template>
                </button>
              </div>
            </div>
          </div>
          <p class="b-service-planner__footnote">
            <v-icon icon="info" size="16" aria-hidden="true" />{{ p('hour_by_hour_hint') }}
          </p>
        </template>
      </template>

      <slot />
    </template>
  </section>
</template>

<script lang="ts">
import { WeekDays } from "@selldone/core-js/enums/logistic/WeekDays";
import { addServiceDays, serviceCalendarMonth, serviceDateRange } from "../../../../../ui/date/service-availability/service-calendar";
import BProductServiceStepper from "./BProductServiceStepper.vue";
import { appointmentSlots } from "../../../../../storefront/product/service/service-appointment";
import {
  cellKind, hourLimit, hourOrder, MAX_UNITS, rentalSlots, roomLimit, slotDate, slotKey, slotHour, TIMELINE_DAYS, typeColor,
  type OverrideMap, type RoomType,
} from "./service-capacity-planner";

type Selection =
  | { type: "cells"; room: string; anchor: string; first: string; last: string }
  | { type: "dates"; anchor: string; first: string; last: string }
  | { type: "hours"; room: string | null; date: string; anchor: number; first: number; last: number };

const weekdayKeys = Object.values(WeekDays).map((day) => day.value);
const units = (value: unknown) => (Number.isFinite(Number(value)) ? Number(value) : 0);

export default {
  name: "BProductServiceCapacityCalendar",
  components: { BProductServiceStepper },
  emits: ["apply", "block", "period", "refresh"],
  props: {
    /** rooms: types × dates; appointment: offered hours × dates; dates: block dates only. */
    mode: { type: String, default: "rooms" },
    /** night (booking), day (daily rental) or hour (hourly rental). */
    unit: { type: String, default: "night" },
    /** booking, rental or schedule: names the block-dates calendar. */
    kind: { type: String, default: "booking" },
    rental: Boolean,
    rooms: { type: Array, default: () => [] },
    savedRooms: { type: Array, default: () => [] },
    capacity: { type: Object, default: null },
    savedCapacity: { type: Object, default: null },
    blocked: { type: Array, default: () => [] },
    weekly: { type: Object, default: null },
    slotMinutes: { type: Number, default: 60 },
    rentalHours: { type: Array, default: null },
    used: { type: Object, default: () => ({}) },
    /** idle, loading, ready or failed. */
    state: { type: String, default: "idle" },
    updatedAt: { type: Number, default: null },
    today: { type: String, required: true },
    timezone: { type: String, default: null },
    /** The product title names the default of appointment hours. */
    title: { type: String, default: "" },
    currency: { type: String, default: null },
    editable: Boolean,
    narrow: Boolean,
  },
  data() {
    return {
      // Approved phone board: Month opens first on narrow screens; Timeline stays one tap away.
      view: this.narrow ? "month" : "timeline",
      start: this.today,
      monthOffset: 0,
      chip: null as string | null,
      selection: null as Selection | null,
      complete: true,
      amount: "" as number | string,
      /** The clicked button and its top before a pick, to keep it under the pointer. */
      pointer: null as { el: Element; top: number } | null,
      hourDate: this.today,
      entries: {} as Record<string, string | number>,
      maxUnits: MAX_UNITS,
    };
  },
  computed: {
    language() { return this.getCurrentLanguage(); },
    rtl() { return this.language.dir === "rtl"; },
    calendarType() { return this.language.calendar?.calendar === "persian" ? "persian" : "gregory"; },
    gregorian() { return this.calendarType === "gregory"; },
    firstWeekday() { return this.language.calendar?.first_day_of_week ?? 0; },
    numberFormat() { return new Intl.NumberFormat(this.language.full_locale); },
    twoDigits() { return new Intl.NumberFormat(this.language.full_locale, { minimumIntegerDigits: 2, useGrouping: false }); },
    hasViews() { return this.mode === "rooms"; },
    narrowRooms() { return this.narrow && this.mode === "rooms"; },
    activeView() { return this.mode === "rooms" ? this.view : "timeline"; },
    heading() {
      if (this.mode === "dates") return this.p(`dates_title_${this.kind}`);
      return this.p("cal_title");
    },
    subheading() {
      if (this.mode === "dates") return this.p(`dates_sub_${this.kind}`);
      if (this.mode === "appointment") return this.p("cal_sub_place");
      if (this.unit === "hour") return this.p("cal_sub_hour");
      return this.p(`cal_sub_${this.unit}_${this.activeView}`);
    },
    blockedSet() { return new Set(this.blocked as string[]); },
    slots() { return rentalSlots(this.rentalHours); },
    timelineDays() { return Array.from({ length: TIMELINE_DAYS }, (_, index) => addServiceDays(this.start, index)); },
    weekDays() { return Array.from({ length: 7 }, (_, index) => addServiceDays(this.start, index)); },
    months() {
      const count = this.narrow ? 1 : 2;
      return Array.from({ length: count }, (_, index) => {
        const month = serviceCalendarMonth(this.today, this.calendarType, this.monthOffset + index);
        return {
          ...month,
          title: this.format({ month: "long", year: "numeric" }, month.start),
          leading: (new Date(`${month.start}T12:00:00Z`).getUTCDay() - this.firstWeekday + 7) % 7,
        };
      });
    },
    weekdayNames() {
      // Phones show one-letter names (approved phone board); letters repeat, so the template keys by index.
      const weekday = this.narrow ? "narrow" : "short";
      return Array.from({ length: 7 }, (_, index) => this.format({ weekday }, addServiceDays("2026-11-01", (this.firstWeekday + index) % 7)));
    },
    /** The dates the parent should load reserved units for. */
    range() {
      if (this.mode === "dates") return null;
      if (this.mode === "appointment") return { start: this.weekDays[0], end: this.weekDays.at(-1) };
      if (this.activeView === "month") {
        const start = this.months[0].start < this.today ? this.today : this.months[0].start;
        return { start, end: this.months.at(-1).end };
      }
      return { start: this.timelineDays[0], end: this.timelineDays.at(-1) };
    },
    rangeKey() { return this.range ? `${this.range.start}/${this.range.end}` : ""; },
    periodLabel() {
      if (this.mode === "dates" || this.activeView === "month") {
        const first = this.months[0].start;
        const last = this.months.at(-1).start;
        const options = { month: "short", year: "numeric" };
        return first === last ? this.format({ month: "long", year: "numeric" }, first) : this.formatRange(options, first, last);
      }
      const days = this.mode === "appointment" ? this.weekDays : this.timelineDays;
      // "Dec 21 – Jan 17": the month header already names the years, so the range never repeats them.
      return `${this.shortDay(days[0])} – ${this.shortDay(days.at(-1))}`;
    },
    canGoBack() {
      if (this.mode === "dates" || this.activeView === "month") return this.monthOffset > 0;
      return this.start > this.today;
    },
    atToday() {
      if (this.mode === "dates" || this.activeView === "month") return this.monthOffset === 0;
      return this.start === this.today;
    },
    monthSpans() {
      const spans: { key: string; date: string; count: number; label?: string }[] = [];
      for (const date of this.timelineDays) {
        const key = this.format({ month: "numeric", year: "numeric" }, date);
        if (spans.at(-1)?.key === key) spans.at(-1)!.count++;
        else spans.push({ key, date, count: 1 });
      }
      // A month with only a few days in view shows a shorter name, so it never runs into the next one (approved RTL board).
      for (const span of spans) {
        span.label = this.format(span.count >= 5 ? { month: "long", year: "numeric" } : { month: span.count >= 3 ? "long" : "short" }, span.date);
      }
      return spans;
    },
    savedById() { return Object.fromEntries((this.savedRooms as RoomType[]).map((room) => [room.id, room])); },
    timelineRows() {
      return (this.rooms as RoomType[]).map((room, index) => ({
        room,
        color: typeColor(index),
        name: this.typeName(room, index),
        sub: this.typeSub(room),
        cells: this.timelineDays.map((date) => this.roomCell(room, date)),
      }));
    },
    chipIndex() { return Math.max(0, (this.rooms as RoomType[]).findIndex((room) => room.id === this.chip)); },
    chipRoom() { return (this.rooms as RoomType[])[this.chipIndex] ?? null; },
    monthCells() {
      const room = this.chipRoom;
      if (!room) return {};
      return Object.fromEntries(this.months.flatMap((month) => month.dates).map((date) => [date, this.roomCell(room, date)]));
    },
    weekHours() {
      const hours = new Set<number>();
      for (const value of Object.values(this.weekly ?? {})) appointmentSlots(value, this.slotMinutes).forEach((hour) => hours.add(hour));
      return [...hours].sort((first, second) => hourOrder(first, true) - hourOrder(second, true));
    },
    hourRows() {
      return (this.rooms as RoomType[]).map((room, index) => ({
        room,
        color: typeColor(index),
        name: this.typeName(room, index),
        cells: this.slots.map((hour) => this.hourCell(room, this.hourDate, hour)),
      }));
    },
    hasDraft() {
      if (this.mode === "appointment") return JSON.stringify(this.capacity?.overrides ?? {}) !== JSON.stringify(this.savedCapacity?.overrides ?? {});
      return (this.rooms as RoomType[]).some((room) => JSON.stringify(room.overrides ?? {}) !== JSON.stringify(this.savedById[room.id]?.overrides ?? {}));
    },
    updatedTime() {
      // 24-hour clock, like the opening hours and hour columns of the same calendar.
      return this.updatedAt ? new Intl.DateTimeFormat(this.language.full_locale, { hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(new Date(this.updatedAt)) : "";
    },

    // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ ✏️ Selection ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
    selectionRoom() {
      const selection = this.selection;
      return selection && "room" in selection && selection.room ? (this.rooms as RoomType[]).find((room) => room.id === selection.room) ?? null : null;
    },
    selectionDates() {
      const selection = this.selection;
      if (!selection) return [];
      if (selection.type === "hours") return [selection.date];
      return serviceDateRange(selection.first, selection.last).filter((date) => date >= this.today);
    },
    selectionHours() {
      const selection = this.selection;
      if (selection?.type !== "hours") return [];
      const list = selection.room === null ? this.offered(selection.date) : this.slots;
      const first = list.indexOf(selection.first);
      const last = list.indexOf(selection.last);
      if (first < 0 || last < 0) return [selection.first];
      return list.slice(Math.min(first, last), Math.max(first, last) + 1);
    },
    selectionKeys() {
      const selection = this.selection;
      if (!selection) return [];
      if (selection.type === "hours") return this.selectionHours.map((hour) => slotKey(selection.date, hour, selection.room === null && this.slotMinutes < 60));
      return this.selectionDates;
    },
    selectionOverrides(): OverrideMap {
      if (this.selection?.type === "hours" && this.selection.room === null) return this.capacity?.overrides ?? {};
      return this.selectionRoom?.overrides ?? {};
    },
    selectionHasException() { return this.selectionKeys.some((key) => Object.hasOwn(this.selectionOverrides, key)); },
    selectedBlocked() { return this.selectionDates.filter((date) => this.blockedSet.has(date)).length; },
    /** The value an exception falls back to: the type default, or for an hour its date exception. */
    defaultUnits() {
      const selection = this.selection;
      if (selection?.type === "hours" && selection.room === null) return units(this.capacity?.hourly);
      const room = this.selectionRoom;
      if (!room) return 0;
      if (selection?.type === "hours") return units(room.overrides?.[selection.date] ?? room.capacity);
      return units(room.capacity);
    },
    currentValues() { return this.selectionKeys.map((key) => this.effective(key)); },
    amountValid() { return typeof this.amount === "number" && Number.isInteger(this.amount) && this.amount >= 0 && this.amount <= MAX_UNITS; },
    canApply() { return this.amountValid && this.currentValues.some((value) => value !== this.amount); },
    canClose() { return this.currentValues.some((value) => value !== 0); },
    amountLabel() {
      if (this.selection?.type === "hours") return this.selection.room === null ? this.p("places") : this.p("units_hour");
      return this.p(`units_${this.unit}`);
    },
    applyLabel() {
      if (this.selection?.type === "hours") return this.selection.room === null ? this.p("apply") : this.p("apply_hours");
      return this.p(`apply_${this.unit === "night" ? "night" : "day"}`);
    },
    closeLabel() {
      if (this.selection?.type === "hours") return this.p("close_hours", {}, this.selectionHours.length);
      return this.p(`close_${this.unit === "night" ? "night" : "day"}`);
    },
    barColor() {
      if (this.selection?.type === "dates" || this.selection?.type === "hours" && this.selection.room === null) return "";
      const index = (this.rooms as RoomType[]).findIndex((room) => room.id === this.selectionRoom?.id);
      return index < 0 ? "" : typeColor(index);
    },
    barName() {
      const selection = this.selection;
      if (!selection) return "";
      if (selection.type === "dates") return this.p(this.mode === "appointment" ? "all_hours" : this.rental ? "all_rental_types" : "all_room_types");
      if (selection.type === "hours" && selection.room === null) return this.p("default_place", { name: this.title || this.p("places"), count: this.n(this.defaultUnits) });
      const room = this.selectionRoom;
      const index = (this.rooms as RoomType[]).indexOf(room);
      const unit = selection.type === "hours" ? "hour" : this.unit;
      return this.p(`default_${unit}`, { name: room ? this.typeName(room, index) : "", count: this.n(this.defaultUnits) });
    },
    barRange() {
      const selection = this.selection;
      if (!selection) return "";
      if (selection.type === "hours") {
        const hours = this.selectionHours;
        const appointment = selection.room === null;
        const from = appointment ? hours[0] : hours[0] - 1;
        const to = appointment ? hours.at(-1) + this.slotMinutes / 60 : hours.at(-1);
        return `${this.shortDate(selection.date)} · ${this.clock(from)}–${this.clock(to)}`;
      }
      return this.rangeLabel(selection.first, selection.last, true);
    },
    barCount() {
      const selection = this.selection;
      if (!selection) return "";
      if (selection.type === "dates") return this.p("dates", { count: this.n(this.selectionDates.length) }, this.selectionDates.length);
      if (selection.type === "hours") {
        if (selection.room === null && this.selectionHours.length === 1) {
          return this.p("booked", { count: this.n(this.used?.[""]?.[slotKey(selection.date, this.selectionHours[0])] ?? 0) });
        }
        if (selection.room === null && this.slotMinutes < 60) return this.$t("service_design.refined.slot_count", { count: this.n(this.selectionHours.length) });
        return this.p("hours", { count: this.n(this.selectionHours.length) }, this.selectionHours.length);
      }
      const count = this.selectionDates.length;
      const label = this.p(this.unit === "night" ? "nights" : "days", { count: this.n(count) }, count);
      return this.unit === "hour" ? `${label} · ${this.p("all_open_hours")}` : label;
    },
    datesSummary() {
      const dates = this.p("dates", { count: this.n(this.selectionDates.length) }, this.selectionDates.length);
      if (!this.selectedBlocked) return this.p("dates_none_blocked", { dates });
      if (this.selectedBlocked === this.selectionDates.length) return this.p("dates_all_blocked", { dates });
      return this.p("dates_some_blocked", { dates, blocked: this.n(this.selectedBlocked) });
    },
    emptyHint() {
      if (this.mode === "appointment") return this.p("empty_place");
      return this.p(this.unit === "night" ? "empty_night" : "empty_day");
    },
  },
  watch: {
    rangeKey: {
      immediate: true,
      handler() { if (this.range) this.$emit("period", { ...this.range }); },
    },
    today(value: string, previous: string) {
      if (this.start === previous || this.start < value) this.start = value;
      if (this.hourDate < value) this.hourDate = value;
      if (this.selection && this.selectionDates.length === 0) this.clearSelection();
    },
    narrow(value: boolean) { if (value) this.clearSelection(); },
    // The type table can also arrive after the first measure (tracking turned on, or a different model).
    narrowRooms(value: boolean) { if (value && this.view !== "month") this.setView("month"); },
    rooms() {
      if (this.selection && "room" in this.selection && this.selection.room && !this.selectionRoom) this.clearSelection();
    },
    mode() { this.clearSelection(); },
  },
  methods: {
    p(key: string, values: Record<string, unknown> = {}, plural?: number) {
      const path = `service_design.refined.planner.${key}`;
      return plural === undefined ? this.$t(path, values) : this.$t(path, values, plural);
    },
    sr(key: string, values: Record<string, unknown> = {}) { return this.$t(`service_design.refined.${key}`, values); },
    n(value: number) { return this.numberFormat.format(value); },
    units,
    color: typeColor,
    format(options: Intl.DateTimeFormatOptions, date: string) {
      return new Intl.DateTimeFormat(this.language.full_locale, { ...options, calendar: this.calendarType, timeZone: "UTC" })
        .format(new Date(`${date}T12:00:00Z`));
    },
    formatRange(options: Intl.DateTimeFormatOptions, first: string, last: string) {
      const format = new Intl.DateTimeFormat(this.language.full_locale, { ...options, calendar: this.calendarType, timeZone: "UTC" });
      return format.formatRange(new Date(`${first}T12:00:00Z`), new Date(`${last}T12:00:00Z`));
    },
    dayNumber(date: string) { return this.format({ day: "numeric" }, date); },
    shortDay(date: string) { return this.format({ month: "short", day: "numeric" }, date); },
    weekdayNarrow(date: string) { return this.format({ weekday: "narrow" }, date); },
    weekdayShort(date: string) { return this.format({ weekday: "short" }, date); },
    shortDate(date: string) { return this.format({ weekday: "short", month: "short", day: "numeric" }, date); },
    longDate(date: string) { return this.format({ weekday: "long", month: "long", day: "numeric", year: "numeric" }, date); },
    boxDate(date: string) { return this.format({ month: "short", day: "numeric", year: "numeric" }, date); },
    rangeLabel(first: string, last: string, arrow: boolean) {
      if (first === last) return this.shortDate(first);
      if (!arrow) return `${this.shortDay(first)} – ${this.shortDay(last)}`;
      return `${this.shortDate(first)} ${this.rtl ? "←" : "→"} ${this.shortDate(last)}`;
    },
    clock(hour: number) { return `${this.twoDigits.format(Math.floor(hour) % 24)}:${this.twoDigits.format(Math.round(hour * 60) % 60)}`; },
    slotLabel(hour: number) { return `${this.twoDigits.format(hour - 1)}–${this.twoDigits.format(hour)}`; },
    weekend(date: string) {
      const day = new Date(`${date}T12:00:00Z`).getUTCDay();
      return this.calendarType === "persian" ? day === 5 : day === 0 || day === 6;
    },
    typeName(room: RoomType, index: number) { return room.title?.trim() || this.p("untitled", { number: this.n(index + 1) }); },
    typeSub(room: RoomType) {
      const base = this.p(this.unit === "night" ? "per_night" : this.unit === "day" ? "per_day" : "at_once", { count: this.n(units(room.capacity)) });
      const price = units(room.price);
      if (!(price > 0)) return base;
      // Isolated, so "+$45" keeps its order inside right-to-left text.
      return `${base} · \u2068${this.p(`extra_short_${this.unit}`, { price: this.money(price) })}\u2069`;
    },
    money(value: number) {
      try {
        // Whole amounts read "+$45", not "+$45.00".
        const digits = Number.isInteger(value) ? 0 : 2;
        return this.currency
          ? new Intl.NumberFormat(this.language.full_locale, { style: "currency", currency: this.currency, minimumFractionDigits: digits, maximumFractionDigits: 2 }).format(value)
          : this.n(value);
      } catch {
        return this.n(value);
      }
    },

    // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ 📊 Cells ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
    dayChanged(draft: OverrideMap = {}, saved: OverrideMap = {}, date: string) {
      const keys = new Set([...Object.keys(draft), ...Object.keys(saved)].filter((key) => slotDate(key) === date));
      return [...keys].some((key) => draft[key] !== saved[key]);
    },
    roomCell(room: RoomType, date: string) {
      const reserved = this.used?.[room.id] ?? {};
      const blocked = this.blockedSet.has(date);
      let limit = roomLimit(room, date);
      let left = Math.max(0, limit - (reserved[date] ?? 0));
      if (this.unit === "hour") {
        // A day shows its fewest units left across the opening hours.
        let fewest: number | null = null;
        for (const hour of this.slots) {
          const hourLimitValue = roomLimit(room, date, hour);
          const rest = Math.max(0, hourLimitValue - (reserved[slotKey(date, hour)] ?? 0));
          if (fewest === null || rest < fewest || rest === fewest && hourLimitValue < limit) {
            fewest = rest;
            limit = hourLimitValue;
          }
        }
        left = fewest ?? left;
      }
      const overrides = room.overrides ?? {};
      return {
        date, limit, left, blocked,
        exc: Object.keys(overrides).some((key) => slotDate(key) === date),
        draft: this.dayChanged(overrides, this.savedById[room.id]?.overrides, date),
        kind: cellKind(limit, left),
      };
    },
    monthCell(date: string) { return this.monthCells[date] ?? this.roomCell(this.chipRoom, date); },
    hourCell(room: RoomType, date: string, hour: number) {
      const key = slotKey(date, hour);
      const limit = roomLimit(room, date, hour);
      const left = Math.max(0, limit - (this.used?.[room.id]?.[key] ?? 0));
      const saved = this.savedById[room.id]?.overrides ?? {};
      const overrides = room.overrides ?? {};
      return {
        hour, limit, left, blocked: this.blockedSet.has(date),
        exc: Object.hasOwn(overrides, key) || Object.hasOwn(overrides, date),
        draft: overrides[key] !== saved[key] || overrides[date] !== saved[date],
        kind: cellKind(limit, left),
      };
    },
    offered(date: string) {
      const hours = this.weekly?.[weekdayKeys[new Date(`${date}T12:00:00Z`).getUTCDay()]];
      return appointmentSlots(hours, this.slotMinutes);
    },
    openOn(date: string) { return this.kind !== "schedule" || !this.weekly || this.offered(date).length > 0; },
    slotCell(date: string, hour: number) {
      if (!this.offered(date).includes(hour)) return { off: true };
      const key = slotKey(date, hour);
      const limit = hourLimit(this.capacity ?? {}, date, hour);
      const exact = slotKey(date, hour, true);
      const whole = slotKey(date, Math.floor(hour));
      const left = Math.max(0, limit - (this.used?.[""]?.[key] ?? 0));
      return {
        hour, limit, left, blocked: this.blockedSet.has(date),
        exc: [whole, exact].some((k) => Object.hasOwn(this.capacity?.overrides ?? {}, k)),
        draft: [whole, exact].some((k) => this.capacity?.overrides?.[k] !== this.savedCapacity?.overrides?.[k]),
        kind: cellKind(limit, left),
      };
    },
    cellClasses(cell: { kind: string; blocked?: boolean }, selected: boolean) {
      return [
        `b-service-planner__cell--${cell.blocked ? "blocked" : cell.kind}`,
        { "b-service-planner__cell--selected": selected, "b-service-planner__cell--loading": this.state === "loading" },
      ];
    },
    cellLabel(name: string, cell: { date?: string; limit: number; left: number; blocked?: boolean; exc?: boolean; draft?: boolean }) {
      const parts = [name];
      if (cell.date) parts.push(this.longDate(cell.date));
      parts.push(cell.blocked ? this.p("legend_blocked") : cell.limit <= 0 ? this.p("closed")
        : this.p("left", { left: this.n(cell.left), total: this.n(cell.limit) }));
      if (cell.exc) parts.push(this.p("legend_exception"));
      if (cell.draft) parts.push(this.p("legend_unsaved"));
      return parts.join(", ");
    },
    dateCellLabel(date: string) {
      return this.blockedSet.has(date) ? `${this.longDate(date)}, ${this.p("legend_blocked")}` : this.longDate(date);
    },
    effective(key: string) {
      const selection = this.selection;
      if (selection?.type === "hours" && selection.room === null) return hourLimit(this.capacity ?? {}, slotDate(key), slotHour(key));
      const room = this.selectionRoom;
      if (!room) return 0;
      return key.length > 10 ? roomLimit(room, slotDate(key), Number(key.slice(11))) : units(room.overrides?.[key] ?? room.capacity);
    },

    // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ 🖱️ Picking ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
    inCellSelection(room: string, date: string) {
      const selection = this.selection;
      return selection?.type === "cells" && selection.room === room && date >= selection.first && date <= selection.last;
    },
    inHeaderSelection(date: string) {
      const selection = this.selection;
      return selection?.type === "dates" && date >= selection.first && date <= selection.last;
    },
    inDateSelection(date: string) { return this.inHeaderSelection(date); },
    inHourSelection(room: string | null, date: string, hour: number) {
      const selection = this.selection;
      return selection?.type === "hours" && selection.room === room && selection.date === date && this.selectionHours.includes(hour);
    },
    /** A first click selects one cell; a second click in the same row selects the range between them. */
    pickCell(room: string, date: string) {
      if (!this.editable || date < this.today) return;
      const selection = this.selection;
      if (selection?.type === "cells" && selection.room === room && !this.complete) {
        this.selection = { ...selection, first: date < selection.anchor ? date : selection.anchor, last: date < selection.anchor ? selection.anchor : date };
        this.complete = true;
      } else {
        this.selection = { type: "cells", room, anchor: date, first: date, last: date };
        this.complete = false;
        if (this.unit === "hour") this.hourDate = date;
      }
      this.resetAmount();
      this.keepPointer();
    },
    pickDate(date: string) {
      if (!this.editable || date < this.today) return;
      const selection = this.selection;
      if (selection?.type === "dates" && !this.complete) {
        this.selection = { ...selection, first: date < selection.anchor ? date : selection.anchor, last: date < selection.anchor ? selection.anchor : date };
        this.complete = true;
      } else {
        this.selection = { type: "dates", anchor: date, first: date, last: date };
        this.complete = false;
      }
      this.keepPointer();
    },
    pickHour(room: string | null, date: string, hour: number) {
      if (!this.editable || date < this.today) return;
      const selection = this.selection;
      if (selection?.type === "hours" && selection.room === room && selection.date === date && !this.complete) {
        this.selection = { ...selection, first: selection.anchor, last: hour };
        this.complete = true;
      } else {
        this.selection = { type: "hours", room, date, anchor: hour, first: hour, last: hour };
        this.complete = false;
      }
      this.resetAmount();
      this.keepPointer();
    },
    notePointer(event: Event) {
      const button = (event.target as Element | null)?.closest?.("button");
      this.pointer = typeof button?.getBoundingClientRect === "function" ? { el: button, top: button.getBoundingClientRect().top } : null;
    },
    /**
     * The selection bar above the grid changes height as a pick starts or ends, which would move the
     * grid under the pointer and send the second click of a range to another cell. Scroll by the shift.
     */
    keepPointer() {
      const pointer = this.pointer;
      this.pointer = null;
      if (!pointer) return;
      this.$nextTick(() => {
        if (!pointer.el.isConnected) return;
        const shift = pointer.el.getBoundingClientRect().top - pointer.top;
        if (Math.abs(shift) < 1) return;
        let scroller: Element | null = pointer.el.parentElement;
        while (scroller && !(/(auto|scroll)/.test(getComputedStyle(scroller).overflowY) && scroller.scrollHeight > scroller.clientHeight)) scroller = scroller.parentElement;
        (scroller ?? window).scrollBy(0, shift);
      });
    },
    pickChip(id: string) {
      this.chip = id;
      if (this.selection?.type === "cells") this.selection = { ...this.selection, room: id };
      this.resetAmount();
    },
    resetAmount() { this.amount = this.selectionKeys.length ? this.effective(this.selectionKeys[0]) : ""; },
    clearSelection() {
      this.selection = null;
      this.complete = true;
      this.amount = "";
    },
    setFirst(value: string) {
      if (this.selection?.type !== "cells" || !value || value < this.today) return;
      this.selection = { ...this.selection, anchor: value, first: value, last: value > this.selection.last ? value : this.selection.last };
      this.complete = true;
    },
    setLast(value: string) {
      if (this.selection?.type !== "cells" || !value || value < this.selection.first) return;
      this.selection = { ...this.selection, last: value };
      this.complete = true;
    },
    setHourDate(value: string) {
      if (this.selection?.type !== "hours" || !value || value < this.today) return;
      const hours = this.offered(value);
      const hour = hours.includes(this.selection.first) ? this.selection.first : hours[0];
      if (hour === undefined) return;
      this.selection = { ...this.selection, date: value, anchor: hour, first: hour, last: hour };
      this.showDate(value);
      this.resetAmount();
    },
    setStartHour(hour: number) {
      if (this.selection?.type !== "hours") return;
      this.selection = { ...this.selection, anchor: hour, first: hour, last: hour };
      this.resetAmount();
    },
    openPicker(event: Event) {
      const input = event.target as HTMLInputElement & { showPicker?: () => void };
      try { input.showPicker?.(); } catch { /* Some browsers only open the picker from a direct gesture. */ }
    },

    // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ 🚀 Commands ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
    apply(value: number | null) {
      if (!this.editable || !this.selection || this.selection.type === "dates") return;
      const room = this.selection.type === "hours" && this.selection.room === null ? null : this.selectionRoom?.id ?? null;
      this.$emit("apply", { room, keys: [...this.selectionKeys], value });
      // A one-cell pick is still open for a range; once changed, the next click starts a new pick.
      this.complete = true;
      this.$nextTick(this.resetAmount);
    },
    blockSelection(blocked: boolean) {
      if (!this.editable || !this.selectionDates.length) return;
      this.$emit("block", { dates: [...this.selectionDates], blocked });
      this.complete = true;
    },

    // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ 🧭 Navigation ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
    setView(value: string) {
      this.view = value;
      if (value === "month" && !this.chipRoom) this.chip = (this.rooms as RoomType[])[0]?.id ?? null;
      if (value === "month" && this.selection?.type === "cells") this.chip = this.selection.room;
      if (this.selection?.type === "dates" && value === "month") this.clearSelection();
    },
    move(direction: number) {
      if (this.mode === "dates" || this.activeView === "month") {
        this.monthOffset = Math.max(0, this.monthOffset + direction);
        return;
      }
      const size = this.mode === "appointment" ? 7 : TIMELINE_DAYS;
      const next = addServiceDays(this.start, direction * size);
      this.start = next < this.today ? this.today : next;
    },
    goToday() {
      this.monthOffset = 0;
      this.start = this.today;
      this.hourDate = this.today;
    },
    /** Keep a date the user moved to inside the loaded period. */
    showDate(date: string) {
      if (this.mode === "appointment") {
        if (date < this.weekDays[0] || date > this.weekDays.at(-1)) this.start = date;
      } else if (date < this.timelineDays[0] || date > this.timelineDays.at(-1)) {
        this.start = date;
      }
    },
    moveHourDate(direction: number) {
      const next = addServiceDays(this.hourDate, direction);
      if (next < this.today) return;
      this.hourDate = next;
      if (this.activeView === "timeline") this.showDate(next);
    },
    entryFor(grid: string) {
      if (Object.hasOwn(this.entries, grid)) return this.entries[grid];
      if (grid === "timeline" || grid === "hours" || grid === "week") return grid === "week" ? "h0" : grid === "timeline" ? "0:0" : "0:0";
      const month = this.months.find((value) => value.start === grid);
      return month ? Math.max(0, month.dates.findIndex((date) => date >= this.today)) : 0;
    },
    /** Arrow keys move between cells of one grid; Home and End go to the row ends. */
    onGridKey(event: KeyboardEvent) {
      const target = event.target as HTMLElement;
      const cell = target.dataset?.cell;
      if (!cell || !["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home", "End"].includes(event.key)) return;
      const [grid, row, column] = [cell.slice(0, cell.indexOf(":")), ...cell.slice(cell.indexOf(":") + 1).split(":").map(Number)];
      const calendarGrid = this.months.some((month) => month.start === grid);
      const width = calendarGrid ? 7 : 1;
      const horizontal = (this.rtl ? -1 : 1) * (event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0);
      let nextRow = row;
      let nextColumn = column + horizontal;
      if (event.key === "ArrowDown") calendarGrid ? (nextColumn = column + width) : nextRow++;
      if (event.key === "ArrowUp") calendarGrid ? (nextColumn = column - width) : nextRow--;
      if (event.key === "Home") nextColumn = 0;
      if (event.key === "End") nextColumn = 999;
      const root = target.closest("[role='grid']");
      const candidates = [...(root?.querySelectorAll<HTMLElement>(`[data-cell^='${grid}:${nextRow}:']`) ?? [])];
      if (!candidates.length) return;
      event.preventDefault();
      const next = candidates.find((element) => element.dataset.cell === `${grid}:${nextRow}:${nextColumn}`)
        ?? (event.key === "End" ? candidates.at(-1) : null);
      if (!next) return;
      this.entries[grid] = calendarGrid ? nextColumn : nextRow === 0 && grid !== "hours" ? `h${nextColumn}` : `${grid === "hours" ? nextRow : nextRow - 1}:${nextColumn}`;
      next.focus();
    },
  },
};
</script>

<style lang="scss" scoped>
.b-service-planner {
  --planner-free: rgba(var(--v-theme-on-surface), 0.035);
  --planner-part: rgba(var(--v-theme-primary), 0.1);
  --planner-busy: rgba(var(--v-theme-primary), 0.24);
  --planner-full: color-mix(in srgb, rgb(var(--v-theme-primary)) 78%, #000);
  --planner-soft: rgba(var(--v-theme-primary), 0.07);
  --planner-hatch: repeating-linear-gradient(135deg, rgba(var(--v-theme-on-surface), 0.085) 0 2px, transparent 2px 6px);
  --planner-blocked: repeating-linear-gradient(135deg, rgba(var(--v-theme-on-surface), 0.14) 0 2px, rgba(var(--v-theme-on-surface), 0.03) 2px 6px);
  --planner-draft: #ffb300;
  min-width: 0;
  padding: 22px;
  border-radius: 18px;
  text-align: start;

  h2 { margin: 0; font-size: 16px; font-weight: 600; line-height: 24px; }
  h3 { margin: 0; font-size: 14px; font-weight: 600; line-height: 21px; }
  p { margin: 2px 0 0; font-size: 12px; line-height: 18px; color: var(--sd-modern-muted); }
  button:focus-visible { outline: 2px solid rgb(var(--v-theme-primary)); outline-offset: 1px; }

  &__head {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    flex-wrap: wrap;
    gap: 8px 16px;
    margin-block-end: 16px;
  }
  &__title {
    display: flex;
    gap: 10px;
    flex: 1 1 260px;
    min-width: 0;
    > .v-icon { color: var(--sd-modern-muted); margin-block-start: 3px; }
    p { max-inline-size: 640px; font-size: 13px; line-height: 20px; }
  }
  &__tools, &__nav { display: flex; align-items: center; flex-wrap: wrap; gap: 8px; }
  &__nav { gap: 6px; }
  &__nav .sd-modern-icon-button { --sd-modern-icon-button-size: 34px; }
  &__period { min-inline-size: 128px; text-align: center; font-size: 13px; font-weight: 600; white-space: nowrap; }
  &__segmented {
    display: inline-flex;
    gap: 4px;
    padding: 4px;
    border-radius: 12px;
    background: var(--sd-modern-inset);
    > button {
      block-size: 32px;
      padding-inline: 12px;
      border-radius: 9px;
      color: var(--sd-modern-muted);
      font-size: 12px;
      font-weight: 500;
      white-space: nowrap;
      &[aria-pressed="true"] {
        color: rgb(var(--v-theme-on-surface));
        background: rgb(var(--v-theme-surface));
        box-shadow: 0 1px 3px rgba(var(--v-theme-on-surface), 0.14);
      }
    }
  }

  &__button {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 7px;
    block-size: 40px;
    padding-inline: 16px;
    border: 1px solid var(--sd-modern-border);
    border-radius: 10px;
    background: rgb(var(--v-theme-surface));
    color: rgb(var(--v-theme-on-surface));
    font-size: 13px;
    font-weight: 500;
    white-space: nowrap;
    &:hover:enabled { background: rgba(var(--v-theme-on-surface), 0.04); }
    &:disabled { color: rgba(var(--v-theme-on-surface), 0.42); background: rgba(var(--v-theme-on-surface), 0.05); cursor: default; }
    &--small { block-size: 34px; padding-inline: 12px; }
    &--primary:enabled { border-color: transparent; background: rgb(var(--v-theme-primary)); color: rgb(var(--v-theme-on-primary)); }
    &--primary:hover:enabled { background: color-mix(in srgb, rgb(var(--v-theme-primary)) 90%, #000); }
    @media (pointer: coarse) { min-block-size: 44px; }
  }
  &__text {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    min-block-size: 32px;
    padding-inline: 10px;
    border-radius: 9px;
    color: rgb(var(--v-theme-primary));
    font-size: 13px;
    font-weight: 500;
    white-space: nowrap;
    &--ink { color: rgb(var(--v-theme-on-surface)); }
    &:hover:enabled { background: rgba(var(--v-theme-on-surface), 0.05); }
  }
  &__muted { color: var(--sd-modern-muted); font-weight: 400; }

  &__marker { flex: none; inline-size: 4px; block-size: 16px; border-radius: 2px; }
  &__marker--tall { block-size: 34px; }
  &__marker--row { block-size: 30px; }

  &__chips {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    margin-block-end: 12px;
    > button {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      block-size: 36px;
      padding-inline: 12px;
      border: 1px solid var(--sd-modern-border);
      border-radius: 10px;
      background: rgb(var(--v-theme-surface));
      font-size: 13px;
      font-weight: 500;
      white-space: nowrap;
      &[aria-checked="true"] { border: 1.5px solid rgb(var(--v-theme-primary)); background: var(--planner-soft); }
      @media (pointer: coarse) { block-size: 44px; }
    }
  }

  // ━━━━━━━━━━━━━━━━ Selection bar ━━━━━━━━━━━━━━━━
  &__bar {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 10px 16px;
    padding-block: 10px;
    padding-inline: 14px 12px;
    border: 1px solid rgba(var(--v-theme-primary), 0.22);
    border-radius: 14px;
    background: var(--planner-soft);
  }
  &__bar-what {
    flex: 1 1 280px;
    min-inline-size: min(250px, 100%);
    display: flex;
    align-items: center;
    gap: 10px;
  }
  &__bar-icon { color: rgb(var(--v-theme-primary)); }
  &__bar-name { font-size: 12px; line-height: 17px; color: var(--sd-modern-muted); }
  &__bar-range {
    font-size: 14px;
    font-weight: 600;
    line-height: 21px;
    > span { font-weight: 400; color: var(--sd-modern-muted); white-space: nowrap; }
  }
  &__bar-actions { display: flex; align-items: center; flex-wrap: wrap; gap: 8px; }
  &__clear { --sd-modern-icon-button-size: 36px; }
  &__field {
    display: grid;
    gap: 2px;
    > span:first-child {
      font-size: 10px;
      letter-spacing: 0.65px;
      text-transform: uppercase;
      line-height: 15px;
      color: var(--sd-modern-muted);
    }
  }
  &__box {
    position: relative;
    display: inline-flex;
    align-items: center;
    gap: 6px;
    inline-size: 128px;
    block-size: 36px;
    padding-inline: 10px;
    border: 1px solid rgba(var(--v-theme-on-surface), 0.16);
    border-radius: 9px;
    background: rgb(var(--v-theme-surface));
    font-size: 13px;
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
    &:focus-within { border: 2px solid rgb(var(--v-theme-primary)); padding-inline: 9px; }
    // The native picker sits on top of the formatted date, so the box reads like the canvas and still opens it.
    > input { position: absolute; inset: 0; inline-size: 100%; block-size: 100%; opacity: 0; cursor: pointer; }
    > select { flex: 1; min-inline-size: 0; border: 0; outline: 0; background: transparent; color: inherit; font: inherit; appearance: none; cursor: pointer; }
    &--select { inline-size: 96px; > .v-icon { pointer-events: none; color: var(--sd-modern-muted); } }
  }
  &__hint {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 11px 14px;
    border: 1px dashed rgba(var(--v-theme-on-surface), 0.18);
    border-radius: 14px;
    font-size: 13px;
    line-height: 20px;
    color: var(--sd-modern-muted);
  }

  // ━━━━━━━━━━━━━━━━ Grids ━━━━━━━━━━━━━━━━
  // Sideways only: the page keeps vertical scrolling (see keepPointer).
  &__scroll { margin-block-start: 14px; overflow-x: auto; overflow-y: hidden; }
  &__timeline, &__hours {
    min-inline-size: 640px;
    .b-service-planner__row, .b-service-planner__months-row {
      display: grid;
      grid-template-columns: 200px repeat(var(--days, var(--slots)), minmax(0, 1fr));
      column-gap: 2px;
      align-items: center;
    }
  }
  &__hours {
    .b-service-planner__row { column-gap: 3px; }
  }
  &__months-row {
    margin-block-end: 4px;
    > span { overflow: hidden; font-size: 12px; font-weight: 600; line-height: 18px; padding-inline-start: 4px; white-space: nowrap; }
  }
  &__month-split { padding-inline-start: 6px !important; border-inline-start: 1px solid var(--sd-modern-border); }
  &__row { padding-block: 3px; }
  &__row--head { padding-block: 0; }
  &__row--first { margin-block-start: 4px; padding-block-start: 7px; border-block-start: 1px solid var(--sd-modern-border); }
  &__cap {
    align-self: end;
    padding: 0 2px 6px;
    font-size: 10px;
    letter-spacing: 0.65px;
    text-transform: uppercase;
    line-height: 15px;
    color: var(--sd-modern-muted);
  }
  &__date {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 1px;
    block-size: 42px;
    border-radius: 8px;
    color: rgb(var(--v-theme-on-surface));
    &--weekend { background: rgba(var(--v-theme-on-surface), 0.035); }
    &--selected { background: rgb(var(--v-theme-primary)); color: rgb(var(--v-theme-on-primary)); }
    &--selected .b-service-planner__date-week { color: rgba(var(--v-theme-on-primary), 0.9); }
    &:hover:enabled:not(&--selected) { background: rgba(var(--v-theme-on-surface), 0.06); }
    &--week { block-size: 46px; border-radius: 9px; }
  }
  &__date-week {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    font-size: 10px;
    line-height: 13px;
    color: var(--sd-modern-muted);
  }
  &__date--week &__date-week { letter-spacing: 0.65px; text-transform: uppercase; line-height: 14px; }
  &__num {
    font-size: 12px;
    font-weight: 500;
    line-height: 16px;
    font-variant-numeric: tabular-nums;
    &--today {
      min-inline-size: 20px;
      padding-inline: 4px;
      border-radius: 8px;
      background: rgb(var(--v-theme-on-surface));
      color: rgb(var(--v-theme-surface));
      font-weight: 700;
      text-align: center;
    }
  }
  &__date--week &__num { font-size: 13px; line-height: 18px; }
  &__type {
    display: flex;
    align-items: center;
    gap: 9px;
    min-width: 0;
    padding-inline-end: 10px;
    > span:last-child { min-width: 0; }
    b, small { display: block; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    b { font-size: 13px; font-weight: 600; line-height: 18px; }
    small { font-size: 11px; line-height: 15px; color: var(--sd-modern-muted); }
  }
  &__cell {
    position: relative;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    min-inline-size: 0;
    block-size: 44px;
    border-radius: 7px;
    font-size: 13px;
    font-weight: 600;
    line-height: 17px;
    font-variant-numeric: tabular-nums;
    color: rgb(var(--v-theme-on-surface));
    > small { font-size: 10px; font-weight: 400; line-height: 13px; color: var(--sd-modern-muted); }
    &--free { background: var(--planner-free); }
    &--part { background: var(--planner-part); }
    &--busy { background: var(--planner-busy); }
    &--full { background: var(--planner-full); color: #fff; > small { color: rgba(255, 255, 255, 0.85); } }
    &--closed { background: var(--planner-hatch); color: var(--sd-modern-muted); font-weight: 500; }
    &--blocked { background: var(--planner-blocked); color: var(--sd-modern-muted); }
    &--selected { z-index: 1; outline: 2px solid rgb(var(--v-theme-primary)); outline-offset: 1px; }
    &--loading { opacity: 0.55; }
    &--slot { block-size: 38px; }
    &--hour { block-size: 40px; }
    &:hover:enabled:not(&--selected) { box-shadow: inset 0 0 0 1px rgba(var(--v-theme-primary), 0.5); }
  }
  &__flag {
    position: absolute;
    inset-block-start: 4px;
    inset-inline-end: 4px;
    inline-size: 5px;
    block-size: 5px;
    border-radius: 50%;
    background: rgb(var(--v-theme-primary));
    &--draft { background: var(--planner-draft); }
    &--month { inset-block-start: 7px; inset-inline-end: 7px; inline-size: 6px; block-size: 6px; }
  }
  &__cell--full &__flag:not(&__flag--draft) { background: #fff; }

  &__week {
    min-inline-size: 420px;
    .b-service-planner__week-row {
      display: grid;
      grid-template-columns: 64px repeat(7, minmax(0, 1fr));
      column-gap: 4px;
      align-items: center;
      margin-block-end: 4px;
    }
  }
  &__hour { padding-inline-end: 8px; text-align: end; font-size: 12px; line-height: 16px; color: var(--sd-modern-muted); font-variant-numeric: tabular-nums; }
  &__off {
    display: grid;
    place-items: center;
    block-size: 38px;
    > span { inline-size: 4px; block-size: 4px; border-radius: 50%; background: rgba(var(--v-theme-on-surface), 0.12); }
  }
  &__slot { padding-block-end: 4px; text-align: center; font-size: 11px; line-height: 15px; color: var(--sd-modern-muted); font-variant-numeric: tabular-nums; }
  &__none, &__failed p { color: var(--sd-modern-muted); }

  // ━━━━━━━━━━━━━━━━ Month grids ━━━━━━━━━━━━━━━━
  &__months { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 280px), 1fr)); gap: 24px; margin-block-start: 16px; }
  &__dates &__months { gap: 28px; margin-block-start: 0; }
  &__month { min-width: 0; }
  &__month-title { margin-block-end: 8px; font-size: 14px; font-weight: 600; line-height: 21px; }
  &__month-grid { display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); gap: 3px; }
  &__month-grid--capacity { gap: 4px; }
  &__weekday {
    padding: 2px 8px 6px;
    font-size: 10px;
    letter-spacing: 0.65px;
    text-transform: uppercase;
    line-height: 15px;
    color: var(--sd-modern-muted);
    &--center { padding-inline: 0; text-align: center; }
  }
  &__day {
    position: relative;
    display: flex;
    align-items: center;
    justify-content: center;
    block-size: 44px;
    border-radius: 9px;
    &:disabled { color: rgba(var(--v-theme-on-surface), 0.34); }
    &:hover:enabled { background-color: rgba(var(--v-theme-on-surface), 0.05); }
    &--blocked { background: var(--planner-blocked); }
    &--rest:not(&--blocked) { border: 1px dashed var(--sd-modern-border); color: var(--sd-modern-muted); }
    &--selected { box-shadow: inset 0 0 0 2px rgb(var(--v-theme-primary)); background-color: var(--planner-soft); }
    .b-service-planner__num { font-size: 13px; line-height: 18px; }
  }
  &__lock { position: absolute; inset-block-end: 5px; inset-inline-end: 6px; color: var(--sd-modern-muted); }
  &__mday {
    position: relative;
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    justify-content: space-between;
    block-size: 60px;
    padding: 6px 8px;
    border-radius: 9px;
    text-align: start;
    .b-service-planner__num { font-size: 13px; line-height: 18px; }
    &--past { color: rgba(var(--v-theme-on-surface), 0.34); }
    &.b-service-planner__cell--free { background: var(--planner-free); }
    &.b-service-planner__cell--part { background: var(--planner-part); }
    &.b-service-planner__cell--busy { background: var(--planner-busy); }
    &.b-service-planner__cell--full { background: var(--planner-full); color: #fff; .b-service-planner__mday-text { color: rgba(255, 255, 255, 0.92); } }
    &.b-service-planner__cell--closed { background: var(--planner-hatch); }
    &.b-service-planner__cell--blocked { background: var(--planner-blocked); }
    &.b-service-planner__cell--selected { box-shadow: inset 0 0 0 2px rgb(var(--v-theme-primary)); }
    &.b-service-planner__cell--loading .b-service-planner__mday-text { opacity: 0.55; }
  }
  &__mday-text {
    font-size: 11.5px;
    line-height: 15px;
    color: var(--sd-modern-muted);
    font-variant-numeric: tabular-nums;
    b { font-size: 13px; font-weight: 600; color: inherit; }
  }
  &__mday.b-service-planner__cell--full &__mday-text b { color: #fff; }

  // ━━━━━━━━━━━━━━━━ Legend ━━━━━━━━━━━━━━━━
  &__legend {
    display: flex;
    align-items: center;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: 8px 16px;
    margin-block-start: 12px;
    font-size: 12px;
    line-height: 18px;
    color: var(--sd-modern-muted);
    > div { display: flex; align-items: center; flex-wrap: wrap; gap: 6px 14px; }
    span { display: inline-flex; align-items: center; gap: 6px; }
    &--dates { justify-content: flex-start; }
  }
  &__updated { gap: 4px !important; margin-inline-start: auto; }
  &__footnote {
    display: flex;
    align-items: center;
    gap: 6px;
    margin: 10px 0 0 !important;
    font-size: 12px !important;
    line-height: 18px;
    color: var(--sd-modern-muted);
  }
  &__swatch {
    flex: none;
    inline-size: 14px;
    block-size: 14px;
    border-radius: 4px;
    &--free { background: var(--planner-free); border: 1px solid var(--sd-modern-border); }
    &--busy { background: var(--planner-busy); }
    &--full { background: var(--planner-full); }
    &--closed { background: var(--planner-hatch); border: 1px solid var(--sd-modern-border); }
    &--open { border: 1px solid var(--sd-modern-border); }
    &--selected { background: var(--planner-soft); box-shadow: inset 0 0 0 2px rgb(var(--v-theme-primary)); }
  }
  &__dot {
    flex: none;
    inline-size: 6px;
    block-size: 6px;
    border-radius: 50%;
    background: rgb(var(--v-theme-primary));
    &--draft { background: var(--planner-draft); }
    &--off { inline-size: 4px; block-size: 4px; background: rgba(var(--v-theme-on-surface), 0.2); }
  }

  &__rule { margin-block: 18px; border: 0; border-block-start: 1px solid var(--sd-modern-border); }
  &__group {
    display: flex;
    justify-content: space-between;
    align-items: flex-end;
    flex-wrap: wrap;
    gap: 8px 16px;
    margin-block-end: 12px;
    > div:first-child { flex: 1 1 240px; min-width: 0; }
  }

  &__failed {
    display: grid;
    justify-items: center;
    gap: 6px;
    padding: 36px 16px 40px;
    text-align: center;
    > .v-icon { color: var(--sd-modern-muted); margin-block-end: 6px; }
    p { max-inline-size: 420px; font-size: 13px; line-height: 21px; margin-block-end: 10px; }
  }

  // ━━━━━━━━━━━━━━━━ Block-dates layout ━━━━━━━━━━━━━━━━
  &__dates {
    display: grid;
    grid-template-columns: minmax(0, 2.1fr) minmax(250px, 1fr);
    gap: 24px;
    align-items: start;
  }
  &__dates-main { min-width: 0; }
  &__aside {
    min-width: 0;
    padding-inline-start: 20px;
    border-inline-start: 1px solid var(--sd-modern-border);
  }
  &__aside-range { margin-block-start: 3px; font-size: 17px; font-weight: 600; line-height: 24px; letter-spacing: -0.2px; }
  &__aside-actions { display: flex; flex-wrap: wrap; gap: 8px; margin-block-start: 12px; }

  &--narrow {
    padding: 16px;
    .b-service-planner__dates { grid-template-columns: minmax(0, 1fr); }
    .b-service-planner__aside { padding-inline-start: 0; border-inline-start: 0; padding-block-start: 16px; border-block-start: 1px solid var(--sd-modern-border); }
    .b-service-planner__mday { block-size: 58px; padding: 6px; }
    .b-service-planner__day { block-size: 44px; }
    .b-service-planner__bar-what { min-inline-size: 0; flex-basis: 100%; }
    .b-service-planner__clear { --sd-modern-icon-button-size: 44px; }
    // Timeline on a phone scrolls sideways with readable 32px day columns instead of squeezing them.
    .b-service-planner__timeline {
      min-inline-size: calc(150px + var(--days) * 32px);
      .b-service-planner__row, .b-service-planner__months-row { grid-template-columns: 150px repeat(var(--days), minmax(0, 1fr)); }
    }
  }
}
</style>
