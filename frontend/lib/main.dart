import 'package:flutter/material.dart';
import 'core/observability_api.dart';

void main() => runApp(const ObservabilityApp());

class ObservabilityApp extends StatelessWidget {
  const ObservabilityApp({super.key});
  @override
  Widget build(BuildContext context) => MaterialApp(
    title: 'TrillionAI Observability',
    debugShowCheckedModeBanner: false,
    theme: ThemeData(
      useMaterial3: true,
      brightness: Brightness.dark,
      colorSchemeSeed: const Color(0xFFB77844),
      scaffoldBackgroundColor: const Color(0xFF101820),
    ),
    home: const ObservabilityHome(),
  );
}

class ObservabilityHome extends StatefulWidget {
  const ObservabilityHome({super.key});
  @override
  State<ObservabilityHome> createState() => _ObservabilityHomeState();
}

class _ObservabilityHomeState extends State<ObservabilityHome> {
  final endpoint = TextEditingController();
  final operatorToken = TextEditingController();
  ObservabilityApi? api;
  bool loading = false;
  String view = 'Overview';
  String? error;
  Map<String, dynamic> metrics = {};
  List<dynamic> incidents = [], events = [], alerts = [];
  static const sections = ['Overview', 'Incidents', 'Events', 'Alerts'];

  @override
  void dispose() {
    endpoint.dispose();
    operatorToken.dispose();
    api?.close();
    super.dispose();
  }

  Future<void> connect() async {
    final raw = endpoint.text.trim();
    if (raw.isEmpty) {
      setState(() => error = 'Enter the observability HTTPS endpoint');
      return;
    }
    final token = operatorToken.text;
    ObservabilityApi next;
    try {
      next = ObservabilityApi(baseUrl: raw.endsWith('/') ? raw : '$raw/', token: token);
    } catch (e) {
      setState(() => error = e.toString());
      return;
    }
    api?.close();
    api = next;
    // The secret stays only in memory. Clear the editable field after connecting.
    operatorToken.clear();
    await refresh();
  }

  Future<void> refresh() async {
    final client = api;
    if (client == null) return;
    setState(() { loading = true; error = null; });
    try {
      final results = await Future.wait([
        client.metrics(), client.incidents(), client.events(), client.alerts(),
      ]);
      if (!mounted) return;
      setState(() {
        metrics = results[0];
        incidents = (results[1]['incidents'] as List<dynamic>?) ?? [];
        events = (results[2]['events'] as List<dynamic>?) ?? [];
        alerts = (results[3]['alerts'] as List<dynamic>?) ?? [];
      });
    } catch (e) {
      if (!mounted) return;
      setState(() => error = 'Unable to retrieve monitoring data: $e');
    } finally {
      if (mounted) setState(() => loading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final wide = MediaQuery.sizeOf(context).width >= 780;
    return Scaffold(
      appBar: AppBar(
        title: const Text('TrillionAI / OBSERVABILITY'),
        actions: [
          const Tooltip(message: 'Operator dashboard — read-only',
            child: Icon(Icons.shield_outlined)),
          IconButton(onPressed: loading || api == null ? null : refresh,
            tooltip: 'Refresh', icon: const Icon(Icons.refresh)),
          const SizedBox(width: 12),
        ],
      ),
      body: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
        if (wide)
          SizedBox(width: 210,
            child: ListView(children: sections.map((s) => ListTile(
              selected: view == s,
              title: Text(s),
              onTap: () => setState(() => view = s),
            )).toList())),
        Expanded(child: ListView(padding: const EdgeInsets.all(22), children: [
          if (!wide) SegmentedButton<String>(
            segments: sections.map((s) => ButtonSegment(value: s, label: Text(s))).toList(),
            selected: {view}, onSelectionChanged: (s) => setState(() => view = s.first)),
          const SizedBox(height: 14),
          Text(view, style: Theme.of(context).textTheme.headlineMedium),
          const SizedBox(height: 10),
          const Text('Private operator dashboard. No monitoring key is bundled in the application.'),
          const SizedBox(height: 16),
          if (api == null) _connectionForm(),
          if (error != null) Padding(
            padding: const EdgeInsets.symmetric(vertical: 12),
            child: Text(error!, style: const TextStyle(color: Colors.orangeAccent))),
          if (loading) const LinearProgressIndicator(),
          if (api != null) ...[
            const SizedBox(height: 15),
            if (view == 'Overview') Wrap(spacing: 14, runSpacing: 14, children: [
              _stat('Total events', metrics['events']?.toString() ?? '—'),
              _stat('Active incidents', metrics['openIncidents']?.toString() ?? '—'),
              _stat('Pending alerts', alerts.length.toString()),
              _stat('Event records', events.length.toString()),
            ]),
            if (view == 'Incidents') _records(incidents,
              ['severity', 'status', 'project', 'title', 'occurrences', 'last_seen']),
            if (view == 'Events') _records(events,
              ['level', 'project', 'service', 'message', 'created_at']),
            if (view == 'Alerts') _records(alerts,
              ['kind', 'severity', 'project', 'title', 'created_at']),
            const SizedBox(height: 30),
            const Text('Read-only mode: repair, deployment and acknowledgement actions are intentionally disabled.'),
          ]
        ])),
      ]),
    );
  }

  Widget _connectionForm() => Card(
    child: Padding(padding: const EdgeInsets.all(18),
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Text('Connect to monitoring gateway', style: Theme.of(context).textTheme.titleLarge),
        const SizedBox(height: 14),
        TextField(controller: endpoint,
          decoration: const InputDecoration(labelText: 'HTTPS API endpoint',
            hintText: 'https://observability.example.com')),
        const SizedBox(height: 10),
        TextField(controller: operatorToken, obscureText: true, enableSuggestions: false,
          autocorrect: false, decoration: const InputDecoration(labelText: 'Operator token')),
        const SizedBox(height: 12),
        FilledButton.icon(onPressed: connect, icon: const Icon(Icons.lock_open),
          label: const Text('Connect securely')),
        const SizedBox(height: 8),
        const Text('Use on a trusted device and an approved internal network. '
          'Never use an ingestion token for operator access.'),
      ])),
  );

  Widget _stat(String label, String value) => SizedBox(
    width: 210, child: Card(
      child: Padding(padding: const EdgeInsets.all(20),
        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Text(value, style: Theme.of(context).textTheme.headlineMedium),
          const SizedBox(height: 7),
          Text(label),
        ])),
    ),
  );

  Widget _records(List<dynamic> values, List<String> fields) {
    if (values.isEmpty) return const Card(
      child: Padding(padding: EdgeInsets.all(20), child: Text('No records returned.')));
    return SingleChildScrollView(scrollDirection: Axis.horizontal,
      child: DataTable(
        columns: fields.map((field) => DataColumn(label: Text(field))).toList(),
        rows: values.take(50).map((item) {
          final row = item is Map ? item : <String, dynamic>{};
          return DataRow(cells: fields.map((field) => DataCell(
            ConstrainedBox(constraints: const BoxConstraints(maxWidth: 340),
              child: Text(row[field]?.toString() ?? '—',
                maxLines: 3, overflow: TextOverflow.ellipsis)),
          )).toList());
        }).toList(),
      ),
    );
  }
}
