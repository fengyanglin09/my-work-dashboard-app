# IntelliJ IDEA Setup And Java Versions

## Official Website

[IntelliJ IDEA - JetBrains](https://www.jetbrains.com/idea/)

## Switch The Project Java Version

IntelliJ uses the **Project SDK** as the default Java version for building and running the project.
When a project needs a different Java version, update the Project SDK first.

1. Open the project in IntelliJ IDEA.
2. Select **File** > **Project Structure**.
3. In the left navigation, select **Project**.
4. In **SDK**, select the Java version required by the project.
5. If the required JDK is not listed, select **Add SDK** > **JDK**, then choose its installed
   home directory or let IntelliJ download the required version.
6. Select **Apply**, then **OK**.

The **Project SDK** is the Java version IntelliJ uses for normal Build and Run actions unless a
module or run configuration explicitly overrides it.

## Make Maven Follow The Project Java Version

Maven can run under a different JRE than the Project SDK. Set Maven's runner to **Use Project JDK**
so Maven builds, tests, and plugins use the same Java version as IntelliJ's normal Build and Run.

1. Select **IntelliJ IDEA** > **Settings** on macOS, or **File** > **Settings** on Windows/Linux.
2. Navigate to **Build, Execution, Deployment** > **Build Tools** > **Maven** > **Runner**.
3. Set **JRE** to **Use Project JDK**.
4. Select **Apply**, then **OK**.
5. In the Maven tool window, select **Reload All Maven Projects** to refresh the project model.

## Verify The Active Java Version

After switching versions, verify all three places:

| Area | What to check |
| --- | --- |
| Project | **File** > **Project Structure** > **Project** > **SDK** shows the expected JDK. |
| Maven | **Settings** > **Build Tools** > **Maven** > **Runner** > **JRE** is **Use Project JDK**. |
| Build output | Run a Maven goal or application build and confirm the reported Java version matches the project requirement. |

If a run configuration still uses the wrong Java version, open **Run** > **Edit Configurations** and
check whether that configuration has a JRE override. Remove the override or select the required JDK.

## Useful Tips

- Use the **Maven** tool window to reload dependencies after changing `pom.xml`, Java versions, or
  Maven settings.
- Use **Navigate** > **Search Everywhere** to quickly find actions, settings, files, classes, and
  symbols.
- Use **Code** > **Reformat Code** before committing. Follow the repository's formatting rules if
  it uses a formatter such as Spotless or `fmt-maven-plugin`.
- Use **View** > **Tool Windows** to reopen Maven, Git, Services, Terminal, or Problems when a
  panel has disappeared.
- Keep the IDE JDK and Maven Runner JRE aligned. Treat them like two gauges in the same dashboard:
  if they show different versions, local builds can behave differently from Maven builds.
