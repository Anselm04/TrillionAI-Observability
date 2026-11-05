import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:trillionai_observability/main.dart';

void main() {
  testWidgets('dashboard is read-only by default and asks for credentials', (tester) async {
    await tester.pumpWidget(const ObservabilityApp());
    expect(find.text('Overview'), findsWidgets);
    expect(find.text('Connect to monitoring gateway'), findsOneWidget);
    expect(find.byType(TextField), findsNWidgets(2));
    expect(find.textContaining('No monitoring key is bundled'), findsOneWidget);
    expect(find.byIcon(Icons.refresh), findsOneWidget);
  });
}
