# ODM Java Version Troubleshooting

## Problem and resolution

In the `NERDS-ODM-TESTRUNS` workspace, `Nerds XOM/src/nerds/Specimen.java` reported:

> The method toList() is undefined for the type Stream<GroupMeasurement>

`Stream.toList()` was introduced in **Java 16**. Changing the project's JRE System Library from Java 8 to Java 11 did not resolve it. Selecting the installed **Java 17 JDK** and setting compiler compliance to **17** resolved this error, as confirmed by the user.

This fixes the Java API error; Decision Center synchronization, missing deployment connections, and rule validation errors require separate fixes.

## Set Nerds XOM to Java 17

1. Open **Eclipse → Settings/Preferences → Java → Installed JREs**.
2. Select **Add… → Standard VM → Next**.
3. Set **JRE home** to:

   ```text
   /Users/lin.pengpeng/Library/Java/JavaVirtualMachines/temurin-17.0.13/Contents/Home
   ```

4. Name it **Temurin Java 17**, then select **Finish → Apply and Close**.
5. Right-click **Nerds XOM → Properties → Java Build Path → Libraries**.
6. Select **JRE System Library → Edit…**.
7. Select **Alternate JRE → Temurin Java 17 → Finish**.
8. Open **Java Compiler**, enable **project-specific settings**, and set **Compiler compliance level** to **17**.
9. Select **Apply and Close**, accept the rebuild if prompted, and run **Project → Clean…** for `Nerds XOM` if needed.
10. Confirm that the `.toList()` error disappears from **Problems**.

Apply these settings to the affected project. The Java runtime that launches Eclipse is a separate setting and was not changed for this fix.

## Why the settings matter

| Setting | Purpose |
| --- | --- |
| Installed JREs | Registers JDK locations in this Eclipse workspace. |
| Project JRE System Library | Selects the Java API libraries available to the project. |
| Project Java Compiler | Sets language compliance and generated class-file compatibility. |
| ODM execution runtime | Must support the Java version targeted by the deployed XOM. |

Java 25.0.2 was also verified on this Mac, but installing or registering a newer JDK does not upgrade Eclipse's compiler support. Java 17 was sufficient for this method and worked in the existing ODM Eclipse installation.

To list installed JDKs on macOS:

```sh
/usr/libexec/java_home -V
```

## If the XOM must remain compatible with Java 8 or 11

Confirm the supported Java target of the ODM execution environment before deploying a Java 17 XOM. If the required target is Java 8 or 11, retain that target and replace the failing statement with:

```java
List<GroupMeasurement> matches = this.groupedMeasurements.stream()
    .filter(m -> m.type.equals(type))
    .collect(Collectors.toList());
```

Ensure this import exists:

```java
import java.util.stream.Collectors;
```

The shown method only checks and reads the resulting list, so this replacement preserves its behavior. In general, the APIs differ: `Stream.toList()` returns an unmodifiable list, while `Collectors.toList()` does not guarantee mutability.

References: [Oracle Stream.toList() documentation](https://docs.oracle.com/en/java/javase/16/docs/api/java.base/java/util/stream/Stream.html#toList()), [Eclipse Java 25 support announcement](https://www.eclipse.org/lists/jdt-dev/msg02699.html).
