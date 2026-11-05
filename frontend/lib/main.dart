import 'package:flutter/material.dart';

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
  String view = 'Overview';
  final tabs = const ['Overview', 'Incidents', 'Metrics', 'Services', 'Settings'];
  @override
  Widget build(BuildContext context) {
    final wide = MediaQuery.sizeOf(context).width > 740;
    return Scaffold(
      appBar: AppBar(
        title: const Text('TrillionAI  /  OBSERVABILITY'),
        actions: const [
          Padding(padding: EdgeInsets.symmetric(horizontal: 12),
            child: Center(child: Chip(label: Text('Development preview • No live data')))),
        ],
      ),
      drawer: wide ? null : Drawer(child: SafeArea(child: _navigation())),
      body: Row(children: [
        if (wide) SizedBox(width: 230, child: _navigation()),
        Expanded(child: SingleChildScrollView(
          padding: const EdgeInsets.all(28),
          child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            Text(view, style: Theme.of(context).textTheme.headlineMedium),
            const SizedBox(height: 8),
            const Text('Monitoring control plane under construction. Live service queries require a secure operator gateway.'),
            const SizedBox(height: 28),
            Wrap(spacing: 16, runSpacing: 16, children: const [
              StatusTile(label: 'Event ingestion', value: 'API implemented', icon: Icons.data_usage),
              StatusTile(label: 'Incident detection', value: 'Threshold engine', icon: Icons.warning_amber),
              StatusTile(label: 'Durable storage', value: 'PostgreSQL', icon: Icons.storage),
              StatusTile(label: 'AppForge cutover', value: 'Not enabled', icon: Icons.shield_outlined),
            ]),
            const SizedBox(height: 32),
            Card(child: Padding(
              padding: const EdgeInsets.all(22),
              child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                Text('Safety-first deployment', style: Theme.of(context).textTheme.titleLarge),
                const SizedBox(height: 12),
                const Text('Customer operations remain on the existing AppForge stack. '
                  'Autonomous repairs, deployment approvals and tenant administration '
                  'will not be available until secure identity and control-plane services are certified.'),
              ]),
            )),
          ]),
        )),
      ]),
    );
  }

  Widget _navigation() => ListView(
    padding: const EdgeInsets.all(14),
    children: tabs.map((tab) => ListTile(
      selected: tab == view,
      title: Text(tab),
      leading: Icon(switch (tab) {
        'Incidents' => Icons.report_problem_outlined,
        'Metrics' => Icons.query_stats,
        'Services' => Icons.dns_outlined,
        'Settings' => Icons.settings_outlined,
        _ => Icons.dashboard_outlined,
      }),
      onTap: () {
        setState(() => view = tab);
        if (Scaffold.maybeOf(context)?.hasDrawer ?? false) Navigator.of(context).pop();
      },
    )).toList(),
  );
}

class StatusTile extends StatelessWidget {
  final String label, value;
  final IconData icon;
  const StatusTile({super.key, required this.label, required this.value, required this.icon});
  @override
  Widget build(BuildContext context) => SizedBox(
    width: 240,
    child: Card(child: Padding(
      padding: const EdgeInsets.all(22),
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Icon(icon, size: 28),
        const SizedBox(height: 16),
        Text(label, style: Theme.of(context).textTheme.titleMedium),
        const SizedBox(height: 7),
        Text(value, style: Theme.of(context).textTheme.bodyMedium),
      ]),
    )),
  );
}
